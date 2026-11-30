-- Certificate Timeline MVP database schema
-- Run this in Supabase SQL Editor before starting Phase 2.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  slug text unique not null,
  display_name text not null,
  headline text,
  bio text,
  avatar_url text,
  is_public boolean not null default false,
  constraint profiles_slug_format check (
    slug ~ '^[a-z0-9-]{3,30}$'
  )
);

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  issuer_name text,
  description text,
  start_date date,
  issue_date date,
  expiry_date date,
  verification_url text,
  certificate_url text,
  grading_system text,
  grade_result text,
  completion_status text check (completion_status in ('passed', 'pursuing', 'partial')),
  trust_level text not null default 'self_reported',
  kind text not null default 'certificate' check (kind in ('certificate', 'milestone', 'document')),
  is_public boolean not null default false,
  date_display text not null default 'month' check (date_display in ('full', 'month', 'year'))
);

create table if not exists public.certificate_credentials (
  certificate_id uuid primary key references public.certificates(id) on delete cascade,
  credential_id text not null,
  is_public boolean not null default false
);

create table if not exists public.certificate_documents (
  id uuid primary key default gen_random_uuid(),
  certificate_id uuid not null references public.certificates(id) on delete cascade,
  label text,
  url text not null,
  thumbnail_url text,
  is_public boolean not null default false,
  sort_order integer not null default 0,
  constraint certificate_documents_http_url check (
    url ~* '^https?://' and (thumbnail_url is null or thumbnail_url ~* '^https?://')
  )
);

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

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text unique not null
);

create table if not exists public.certificate_skills (
  certificate_id uuid not null references public.certificates(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  primary key (certificate_id, skill_id)
);

alter table public.profiles enable row level security;
alter table public.certificates enable row level security;
alter table public.certificate_credentials enable row level security;
alter table public.certificate_documents enable row level security;
alter table public.profile_documents enable row level security;
alter table public.skills enable row level security;
alter table public.certificate_skills enable row level security;

grant select on public.certificate_credentials to anon, authenticated;
grant insert, update, delete on public.certificate_credentials to authenticated;
grant select on public.profile_documents to anon, authenticated;
grant insert, update, delete on public.profile_documents to authenticated;

create policy "Public profiles are readable"
  on public.profiles for select
  using (is_public = true);

create policy "Users read their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Owners read their credential IDs"
  on public.certificate_credentials for select
  using (
    exists (
      select 1 from public.certificates
      where certificates.id = certificate_credentials.certificate_id
        and certificates.profile_id = auth.uid()
    )
  );

create policy "Public credential IDs are readable when explicitly public"
  on public.certificate_credentials for select
  using (
    is_public = true
    and exists (
      select 1 from public.certificates
      join public.profiles on profiles.id = certificates.profile_id
      where certificates.id = certificate_credentials.certificate_id
        and certificates.is_public = true
        and profiles.is_public = true
    )
  );

create policy "Owners manage their credential IDs"
  on public.certificate_credentials for all
  using (
    exists (
      select 1 from public.certificates
      where certificates.id = certificate_credentials.certificate_id
        and certificates.profile_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.certificates
      where certificates.id = certificate_credentials.certificate_id
        and certificates.profile_id = auth.uid()
    )
  );

create policy "Public certificates are readable"
  on public.certificates for select
  using (
    is_public = true
    and exists (
      select 1 from public.profiles
      where profiles.id = certificates.profile_id
        and profiles.is_public = true
    )
  );

create policy "Users read their own certificates"
  on public.certificates for select
  using (auth.uid() = profile_id);

create policy "Users insert their own certificates"
  on public.certificates for insert
  with check (auth.uid() = profile_id);

create policy "Users update their own certificates"
  on public.certificates for update
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

create policy "Users delete their own certificates"
  on public.certificates for delete
  using (auth.uid() = profile_id);

create policy "Public documents are readable"
  on public.certificate_documents for select
  using (
    is_public = true
    and exists (
      select 1 from public.certificates
      join public.profiles on profiles.id = certificates.profile_id
      where certificates.id = certificate_documents.certificate_id
        and certificates.is_public = true
        and profiles.is_public = true
    )
  );

create policy "Users read their own documents"
  on public.certificate_documents for select
  using (
    exists (
      select 1 from public.certificates
      where certificates.id = certificate_documents.certificate_id
        and certificates.profile_id = auth.uid()
    )
  );

create policy "Users manage documents on their certificates"
  on public.certificate_documents for all
  using (
    exists (
      select 1 from public.certificates
      where certificates.id = certificate_documents.certificate_id
        and certificates.profile_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.certificates
      where certificates.id = certificate_documents.certificate_id
        and certificates.profile_id = auth.uid()
    )
  );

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

create policy "Certificate skills are public when certificate is public"
  on public.certificate_skills for select
  using (
    exists (
      select 1 from public.certificates
      join public.profiles on profiles.id = certificates.profile_id
      where certificates.id = certificate_skills.certificate_id
        and certificates.is_public = true
        and profiles.is_public = true
    )
  );

create policy "Users manage skills on their certificates"
  on public.certificate_skills for all
  using (
    exists (
      select 1 from public.certificates
      where certificates.id = certificate_skills.certificate_id
        and certificates.profile_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.certificates
      where certificates.id = certificate_skills.certificate_id
        and certificates.profile_id = auth.uid()
    )
  );

create policy "Skills are readable"
  on public.skills for select
  using (true);

create policy "Authenticated users can insert skills"
  on public.skills for insert
  to authenticated
  with check (true);
