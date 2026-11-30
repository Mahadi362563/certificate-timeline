create table if not exists public.profile_documents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  url text not null,
  thumbnail_url text,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  constraint profile_documents_http_url check (
    url ~* '^https?://' and (thumbnail_url is null or thumbnail_url ~* '^https?://')
  )
);

create index if not exists profile_documents_profile_created_idx
  on public.profile_documents (profile_id, created_at desc);

alter table public.profile_documents enable row level security;

grant select on public.profile_documents to anon, authenticated;
grant insert, update, delete on public.profile_documents to authenticated;

create policy "Public profile documents are readable"
  on public.profile_documents for select
  using (
    is_public = true
    and exists (
      select 1 from public.profiles
      where profiles.id = profile_documents.profile_id
        and profiles.is_public = true
    )
  );

create policy "Users read their own profile documents"
  on public.profile_documents for select
  using (auth.uid() = profile_id);

create policy "Users manage their own profile documents"
  on public.profile_documents for all
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);
