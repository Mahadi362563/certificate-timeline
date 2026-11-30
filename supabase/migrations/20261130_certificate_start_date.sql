begin;

alter table public.certificates
  add column if not exists start_date date;

commit;
