begin;

create table if not exists public.certificate_credentials (
  certificate_id uuid primary key references public.certificates(id) on delete cascade,
  credential_id text not null,
  is_public boolean not null default false
);

alter table public.certificate_credentials enable row level security;

grant select on public.certificate_credentials to anon, authenticated;
grant insert, update, delete on public.certificate_credentials to authenticated;

drop policy if exists "Owners read their credential IDs" on public.certificate_credentials;
create policy "Owners read their credential IDs"
  on public.certificate_credentials for select
  using (
    exists (
      select 1 from public.certificates
      where certificates.id = certificate_credentials.certificate_id
        and certificates.profile_id = auth.uid()
    )
  );

drop policy if exists "Public credential IDs are readable when explicitly public" on public.certificate_credentials;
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

drop policy if exists "Owners manage their credential IDs" on public.certificate_credentials;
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

insert into public.certificate_credentials (certificate_id, credential_id)
select id, credential_id
from public.certificates
where credential_id is not null
on conflict (certificate_id) do nothing;

alter table public.certificates drop column if exists credential_id;

commit;
