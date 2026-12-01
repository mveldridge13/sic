-- Feedback comes in two kinds: product (ideas, feature requests, things that could work better)
-- and support (something's broken or wrong). Each asks a second, optional question, kept in details:
-- "How would it help?" for product, "What did you expect?" for support.
-- Rows sent before this (and by app builds that don't send a kind) count as product.

alter table public.feedback
  add column kind    text not null default 'product' check (kind in ('product', 'support')),
  add column details text check (details is null or char_length(details) <= 5000);
