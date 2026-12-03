-- Guests say "I've paid" from their link.
--
-- A guest (no account) can now record paying someone back from their private link, the same way
-- a member does in the app: it's saved as 'pending', the person paid gets the usual
-- "Jamie says they paid you · Did it arrive?" with Confirm / Not received, and it counts only once
-- they confirm. Nothing a guest records changes a balance on its own.
--
-- Limits, since a link is only a secret in a URL:
--   * only to someone with a sic account (they're the one who confirms), and only someone the
--     guest owes in the group's "who pays whom"
--   * at most what's still owed to them, less what's already waiting to be confirmed
--   * at most 10 payments from one guest a day (cancelled ones count)
-- The guest can cancel a payment of theirs that's still waiting.

-- ─── The link's guest and group, or the "isn't working" error ────────────────
create function public.guest_link_open(p_token text) returns public.guest_links
language plpgsql stable security definer set search_path = '' as $$
declare
  v_link public.guest_links;
begin
  select l.* into v_link from public.guest_links l where l.token = p_token and l.revoked_at is null;
  if v_link.token is null
     or not exists (select 1 from public.groups where id = v_link.group_id and archived_at is null)
     or exists (select 1 from public.profiles where id = v_link.guest_id and claimed_by is not null)
     or not exists (select 1 from public.group_members
                    where group_id = v_link.group_id and user_id = v_link.guest_id and left_at is null) then
    raise exception 'This link isn’t working any more. Ask the person who sent it for a new one.' using errcode = '22023';
  end if;
  return v_link;
end $$;

revoke execute on function public.guest_link_open(text) from public, anon, authenticated;

-- ─── What the link shows: as before, plus what the page needs to pay ─────────
-- New: guest_id; on each transfer from_id, to_id, sent (already waiting to be confirmed) and
-- can_pay (the guest can record paying it); on each payment its id and can_cancel.
create or replace function public.guest_view(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_link public.guest_links := public.guest_link_open(p_token);
  v_group public.groups;
  v_guest public.profiles;
  v_owner uuid;
  v_payid jsonb;
  v_transfers jsonb;
begin
  select * into v_group from public.groups where id = v_link.group_id;
  select * into v_guest from public.profiles where id = v_link.guest_id;

  update public.guest_links set last_viewed_at = now() where token = p_token;

  select user_id into v_owner from public.group_members
  where group_id = v_group.id and role = 'owner' and left_at is null limit 1;

  select coalesce(jsonb_agg(jsonb_build_object(
           'from', pf.name, 'to', pt.name, 'amount', t.amount_cents,
           'guest_pays', t.from_user_id = v_guest.id, 'to_owner', t.to_user_id = v_owner,
           'from_id', t.from_user_id, 'to_id', t.to_user_id,
           'sent', case when t.from_user_id = v_guest.id then (
             select coalesce(sum(s.amount_cents), 0) from public.settlements s
             where s.group_id = v_group.id and s.from_user_id = v_guest.id and s.to_user_id = t.to_user_id
               and s.status::text = 'pending') else 0 end,
           'can_pay', t.from_user_id = v_guest.id and not pt.is_guest and v_group.closed_at is null)
           order by t.amount_cents desc), '[]'::jsonb)
    into v_transfers
  from public.simplified_transfers(v_group.id) t
  join public.profiles pf on pf.id = t.from_user_id
  join public.profiles pt on pt.id = t.to_user_id
  where v_guest.id in (t.from_user_id, t.to_user_id);

  -- The owner's PayID, only when the guest has to pay the owner (PayID is Australian: AUD only).
  if v_group.currency = 'AUD' and exists (
    select 1 from public.simplified_transfers(v_group.id) t where t.from_user_id = v_guest.id and t.to_user_id = v_owner
  ) then
    select jsonb_build_object('type', pm.payid_type, 'value', pm.value, 'account_name', pm.account_name)
      into v_payid
    from public.payment_methods pm where pm.user_id = v_owner and pm.kind = 'payid';
  end if;

  return jsonb_build_object(
    'group', jsonb_build_object('name', v_group.name, 'icon', v_group.icon, 'currency', v_group.currency,
                                'closed', v_group.closed_at is not null),
    'guest', v_guest.name,
    'guest_id', v_guest.id,
    'owner', (select name from public.profiles where id = v_owner),
    'balance', public.member_net_balance(v_group.id, v_guest.id),
    'transfers', v_transfers,
    'payid', v_payid,
    'expenses', (
      select coalesce(jsonb_agg(x order by x ->> 'date' desc, x ->> 'created' desc), '[]'::jsonb) from (
        select jsonb_build_object(
          'description', e.description,
          'date', e.occurred_at,
          'created', e.created_at,
          'amount', e.amount_cents,
          'payer', pp.name,
          'paid_by_guest', e.payer_id = v_guest.id,
          'share', (select s.amount_cents from public.expense_splits s where s.expense_id = e.id and s.user_id = v_guest.id),
          'category', e.category,
          'original_currency', e.original_currency,
          'original_amount', e.original_amount
        ) as x
        from public.expenses e
        join public.profiles pp on pp.id = e.payer_id
        where e.group_id = v_group.id and e.deleted_at is null
          and (e.payer_id = v_guest.id
               or exists (select 1 from public.expense_splits s where s.expense_id = e.id and s.user_id = v_guest.id))
        order by e.occurred_at desc, e.created_at desc
        limit 200
      ) rows
    ),
    'payments', (
      select coalesce(jsonb_agg(x order by x ->> 'date' desc), '[]'::jsonb) from (
        select jsonb_build_object(
          'id', st.id,
          'from', pf.name, 'to', pt.name, 'amount', st.amount_cents, 'date', st.occurred_at,
          'guest_paid', st.from_user_id = v_guest.id, 'pending', st.status::text = 'pending',
          'can_cancel', st.status::text = 'pending' and st.created_by = v_guest.id and v_group.closed_at is null
        ) as x
        from public.settlements st
        join public.profiles pf on pf.id = st.from_user_id
        join public.profiles pt on pt.id = st.to_user_id
        where st.group_id = v_group.id and st.status::text in ('recorded', 'pending')
          and v_guest.id in (st.from_user_id, st.to_user_id)
        order by st.occurred_at desc
        limit 200
      ) rows
    )
  );
end $$;

-- ─── "I've paid" ──────────────────────────────────────────────────────────────
create function public.guest_record_payment(p_token text, p_to_user_id uuid, p_amount_cents bigint, p_note text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_link public.guest_links := public.guest_link_open(p_token);
  v_owed bigint;
  v_sent bigint;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_id uuid;
begin
  if p_amount_cents is null or p_amount_cents <= 0 then
    raise exception 'Enter an amount more than zero' using errcode = '22023';
  end if;
  if v_note is not null and char_length(v_note) > 280 then
    raise exception 'The note is too long' using errcode = '22023';
  end if;
  if public.is_group_closed(v_link.group_id) then
    raise exception 'This group is closed, so payments can’t be added' using errcode = '23514';
  end if;
  -- Someone with an account, who can confirm it.
  if not exists (
    select 1 from public.profiles p
    join public.group_members m on m.user_id = p.id and m.group_id = v_link.group_id and m.left_at is null
    where p.id = p_to_user_id and not p.is_guest
  ) then
    raise exception 'They can’t confirm payments in sic. Let them know you’ve paid instead.' using errcode = '22023';
  end if;

  select coalesce(sum(t.amount_cents), 0) into v_owed
  from public.simplified_transfers(v_link.group_id) t
  where t.from_user_id = v_link.guest_id and t.to_user_id = p_to_user_id;
  select coalesce(sum(s.amount_cents), 0) into v_sent
  from public.settlements s
  where s.group_id = v_link.group_id and s.from_user_id = v_link.guest_id and s.to_user_id = p_to_user_id
    and s.status::text = 'pending';
  if v_owed - v_sent <= 0 then
    raise exception 'There’s nothing left to pay them. Anything you’ve sent is waiting for them to confirm.' using errcode = '22023';
  end if;
  if p_amount_cents > v_owed - v_sent then
    raise exception 'That’s more than you owe them' using errcode = '22023';
  end if;

  if (select count(*) from public.settlements
      where created_by = v_link.guest_id and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'That’s a lot of payments for one day. Try again tomorrow.' using errcode = '23505';
  end if;

  insert into public.settlements (group_id, from_user_id, to_user_id, amount_cents, note, created_by, status)
  values (v_link.group_id, v_link.guest_id, p_to_user_id, p_amount_cents, v_note, v_link.guest_id, 'pending')
  returning id into v_id;

  insert into public.notifications (user_id, kind, group_id, actor_id, amount_cents, settlement_id)
  values (p_to_user_id, 'payment_to_confirm', v_link.group_id, v_link.guest_id, p_amount_cents, v_id);
  return v_id;
end $$;

-- ─── Cancel one that's still waiting ─────────────────────────────────────────
create function public.guest_cancel_payment(p_token text, p_settlement_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_link public.guest_links := public.guest_link_open(p_token);
  s public.settlements;
begin
  select * into s from public.settlements
  where id = p_settlement_id and group_id = v_link.group_id and created_by = v_link.guest_id
  for update;
  if s.id is null then
    raise exception 'Payment not found' using errcode = 'P0002';
  end if;
  if s.status::text <> 'pending' then
    raise exception 'This payment has already been confirmed or cancelled' using errcode = '22023';
  end if;
  update public.settlements set status = 'voided' where id = s.id;
end $$;

revoke execute on function
  public.guest_record_payment(text, uuid, bigint, text),
  public.guest_cancel_payment(text, uuid)
from public;
grant execute on function
  public.guest_record_payment(text, uuid, bigint, text),
  public.guest_cancel_payment(text, uuid)
to anon, authenticated;
