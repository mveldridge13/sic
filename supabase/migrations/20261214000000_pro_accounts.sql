-- Pro accounts: who has sic. Pro. There's no billing yet, so rows are added by hand (SQL editor or
-- service role) to try Pro features; billing will add and remove them later.
--
-- A table of its own rather than a column on profiles: co-members can read each other's profiles,
-- and whether you pay for Pro is nobody else's business. People can read only their own row and
-- can't add, change or remove one themselves (no insert, update or delete policies).
create table public.pro_accounts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  since timestamptz not null default now(),
  -- Where it came from: 'manual' for now; later 'play', 'app_store', 'web'.
  source text not null default 'manual'
);

alter table public.pro_accounts enable row level security;

create policy "read your own Pro" on public.pro_accounts for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.pro_accounts from anon;
revoke insert, update, delete on public.pro_accounts from authenticated;
