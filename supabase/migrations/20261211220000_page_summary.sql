-- One saved summary per organization, from that organization's connected Page.
-- Review before applying. This does not call a model, request read_insights, or publish.
-- audience_ages stays null unless a later Graph response actually returns audience ages.

create table public.page_summaries (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade,
  facebook_page_id uuid not null references public.facebook_pages (id) on delete cascade,
  meta_page_id text not null,
  newest_post_id text,
  newest_post_at timestamptz,
  post_count integer not null default 0 check (post_count >= 0),
  image_count integer check (image_count is null or image_count >= 0),
  video_count integer check (video_count is null or video_count >= 0),
  other_count integer check (other_count is null or other_count >= 0),
  posts_per_week numeric(8,1) check (posts_per_week is null or posts_per_week >= 0),
  topics text[] not null default '{}',
  tone text,
  audience_ages text[],
  model_called boolean not null default false,
  refreshed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (newest_post_id is null or char_length(newest_post_id) between 1 and 200),
  check (char_length(meta_page_id) between 5 and 40),
  check (tone is null or char_length(tone) between 1 and 200),
  check (cardinality(topics) <= 8)
);

alter table public.page_summaries enable row level security;
alter table public.page_summaries force row level security;
revoke all on public.page_summaries from anon, authenticated;

grant select (
  organization_id,
  brand_id,
  facebook_page_id,
  meta_page_id,
  newest_post_id,
  newest_post_at,
  post_count,
  image_count,
  video_count,
  other_count,
  posts_per_week,
  topics,
  tone,
  audience_ages,
  model_called,
  refreshed_at,
  created_at,
  updated_at
) on public.page_summaries to authenticated;

create policy page_summary_select on public.page_summaries
for select to authenticated using (public.is_org_member(organization_id));
