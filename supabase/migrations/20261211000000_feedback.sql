-- Profile → Send feedback.
--
-- The send-feedback edge function saves each message here, then emails it to feedback@sic-app.com
-- (with the sender's email as reply-to) and sets emailed_at. Saving first means nothing is lost if
-- the email fails or isn't set up yet: anything with emailed_at null can be read here.
-- A screenshot, if attached, goes in the email only; it isn't stored.

create table public.feedback (
  id             uuid primary key default gen_random_uuid(),
  -- Deleting your account deletes your feedback here too (the copy already emailed stays in the inbox).
  user_id        uuid references auth.users (id) on delete cascade,
  email          text,
  name           text,
  message        text not null check (char_length(message) between 1 and 5000),
  app_version    text,
  platform       text,
  device         text,
  has_screenshot boolean not null default false,
  emailed_at     timestamptz,
  email_error    text,
  created_at     timestamptz not null default now()
);

create index feedback_user_recent on public.feedback (user_id, created_at desc);

-- Server only: no policies, so the app can't read or change it. The function uses the service role.
alter table public.feedback enable row level security;
revoke all on public.feedback from public, anon, authenticated;
