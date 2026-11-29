-- Receipts are for everyone in the group; who owes what is for the owner and co-owners.
--
-- 1. Any current member can see every receipt photo in the group, through group_receipts() and
--    the storage policy. That shows the shop, date, total and who paid, never anyone's share.
-- 2. On an expense you're part of but didn't add, you read only your own share (expense_splits)
--    and an item list that names only you (visible_items): each line's name and price, whether
--    you had it, how many you had, and how many other people shared it. The owner, co-owners
--    and whoever added the expense still see everything, so they can check and edit it.
--
-- The raw expenses.items column stays readable for now so older app builds keep working; it can
-- be locked once everyone is on a build that reads visible_items.

-- ─── 1. Receipts for every member ────────────────────────────────────────────

-- Is this receipt photo on an expense in a group you're in? SECURITY DEFINER so the storage
-- policy can look at expenses you can't otherwise read.
create function public.receipt_in_my_group(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.expenses e
    where e.receipt_path = p_path and e.deleted_at is null and public.is_group_member(e.group_id)
  );
$$;

drop policy "read own receipts and receipts on readable expenses" on storage.objects;
create policy "read own receipts and receipts in my groups" on storage.objects for select to authenticated
  using (
    bucket_id = 'receipts'
    and (owner_id = (select auth.uid())::text or public.receipt_in_my_group(name))
  );

-- Every receipt in a group, newest first: what the Receipts page lists. No shares.
create function public.group_receipts(p_group_id uuid)
returns table (
  expense_id uuid,
  description text,
  amount_cents bigint,
  payer_id uuid,
  occurred_at timestamptz,
  category text,
  original_currency text,
  original_amount bigint,
  receipt_path text
)
language sql stable security definer set search_path = '' as $$
  select e.id, e.description, e.amount_cents, e.payer_id, e.occurred_at, e.category::text,
         e.original_currency::text, e.original_amount, e.receipt_path
  from public.expenses e
  where e.group_id = p_group_id
    and e.receipt_path is not null
    and e.deleted_at is null
    and public.is_group_member(p_group_id)
  order by e.occurred_at desc, e.created_at desc;
$$;

-- ─── 2. Your own share only ──────────────────────────────────────────────────

drop policy "read splits of readable expenses" on public.expense_splits;
create policy "read every share of visible expenses, your own of the rest" on public.expense_splits for select to authenticated
  using (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id
        and (
          public.can_see_expense(e.group_id, e.created_by)
          or (user_id = (select auth.uid()) and public.is_group_member(e.group_id))
        )
    )
  );

-- The items as the reader may see them (a computed column: select `visible_items` on expenses).
-- Full for the owner, co-owners and whoever added it; otherwise every line with only you named.
create function public.visible_items(e public.expenses) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid text := (select auth.uid())::text;
begin
  if e.items is null or jsonb_typeof(e.items) <> 'array' then
    return null;
  end if;
  if public.can_see_expense(e.group_id, e.created_by) then
    return e.items;
  end if;
  return (
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'name', i -> 'name',
        'amount_cents', i -> 'amount_cents',
        'user_ids', case when (i -> 'user_ids') ? uid then jsonb_build_array(uid) else '[]'::jsonb end,
        'others', jsonb_array_length(coalesce(i -> 'user_ids', '[]'::jsonb)) - case when (i -> 'user_ids') ? uid then 1 else 0 end
      )
      || case
           when (i -> 'units') ? uid then jsonb_build_object('units', jsonb_build_object(uid, i -> 'units' -> uid))
           else '{}'::jsonb
         end
      order by n), '[]'::jsonb)
    from jsonb_array_elements(e.items) with ordinality as t(i, n)
  );
end $$;

revoke execute on function public.receipt_in_my_group(text), public.group_receipts(uuid), public.visible_items(public.expenses) from public, anon;
grant execute on function public.receipt_in_my_group(text), public.group_receipts(uuid), public.visible_items(public.expenses) to authenticated;
