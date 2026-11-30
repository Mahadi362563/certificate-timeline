begin;

alter table public.profiles
  add column if not exists section_order text[] not null default array[
    'learning_timeline',
    'profile_documents',
    'personal_information',
    'professional_certifications',
    'other_certifications'
  ]::text[];

create table if not exists public.profile_sections (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  constraint profile_sections_profile_id_id_unique unique (profile_id, id)
);

create index if not exists profile_sections_profile_created_idx
  on public.profile_sections (profile_id, created_at);

create table if not exists public.profile_section_entries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  section_key text not null,
  custom_section_id uuid,
  title text not null,
  value text,
  issuer_name text,
  description text,
  url text,
  start_date date,
  issue_date date,
  expiry_date date,
  date_display text not null default 'month' check (date_display in ('full', 'month', 'year')),
  is_public boolean not null default false,
  show_in_timeline boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint profile_section_entries_section_check check (
    (custom_section_id is null and section_key in (
      'personal_information',
      'professional_certifications',
      'other_certifications'
    ))
    or (
      custom_section_id is not null
      and section_key = 'custom:' || custom_section_id::text
    )
  ),
  constraint profile_section_entries_custom_section_fk
    foreign key (profile_id, custom_section_id)
    references public.profile_sections (profile_id, id)
    on delete cascade,
  constraint profile_section_entries_http_url check (
    url is null or url ~* '^https?://'
  )
);

create index if not exists profile_section_entries_profile_section_sort_idx
  on public.profile_section_entries (profile_id, section_key, sort_order, created_at desc);

alter table public.profile_sections enable row level security;
alter table public.profile_section_entries enable row level security;

grant select on public.profile_sections to anon, authenticated;
grant insert, update, delete on public.profile_sections to authenticated;
grant select on public.profile_section_entries to anon, authenticated;
grant insert, update, delete on public.profile_section_entries to authenticated;

create policy "Public custom profile sections are readable"
  on public.profile_sections for select
  using (
    is_public = true
    and exists (
      select 1 from public.profiles
      where profiles.id = profile_sections.profile_id
        and profiles.is_public = true
    )
  );

create policy "Users manage their own custom profile sections"
  on public.profile_sections for all
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

create policy "Public profile section entries are readable"
  on public.profile_section_entries for select
  using (
    is_public = true
    and exists (
      select 1 from public.profiles
      where profiles.id = profile_section_entries.profile_id
        and profiles.is_public = true
    )
    and (
      custom_section_id is null
      or exists (
        select 1 from public.profile_sections
        where profile_sections.id = profile_section_entries.custom_section_id
          and profile_sections.profile_id = profile_section_entries.profile_id
          and profile_sections.is_public = true
      )
    )
  );

create policy "Users manage their own profile section entries"
  on public.profile_section_entries for all
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

commit;
