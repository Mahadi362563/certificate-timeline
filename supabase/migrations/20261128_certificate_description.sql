alter table public.certificates
  add column if not exists description text;
