begin;

alter table public.certificates
  drop constraint if exists certificates_kind_check;

alter table public.certificates
  add constraint certificates_kind_check
  check (kind in ('certificate', 'milestone', 'document'));

commit;