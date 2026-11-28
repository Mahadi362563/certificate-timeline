begin;

alter table public.certificates
  alter column completion_status drop default,
  alter column completion_status drop not null;

update public.certificates
set completion_status = null
where completion_status = 'passed';

commit;
