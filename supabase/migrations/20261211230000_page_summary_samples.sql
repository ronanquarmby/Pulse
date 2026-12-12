-- Store the Page's own post text and any view count Graph returns.
-- A missing view count stays null. This does not request audience age and does not call a model.

alter table public.page_summaries
  add column samples jsonb not null default '[]'::jsonb,
  add column views_note text;

grant select (samples, views_note) on public.page_summaries to authenticated;
