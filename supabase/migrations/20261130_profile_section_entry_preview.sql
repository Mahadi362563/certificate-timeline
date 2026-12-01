begin;

alter table public.profile_section_entries
  add column if not exists thumbnail_url text;

alter table public.profile_section_entries
  drop constraint if exists profile_section_entries_thumbnail_http_url;

alter table public.profile_section_entries
  add constraint profile_section_entries_thumbnail_http_url
  check (thumbnail_url is null or thumbnail_url ~* '^https?://');

commit;
