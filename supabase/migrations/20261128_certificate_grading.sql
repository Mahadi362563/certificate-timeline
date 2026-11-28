begin;

alter table public.certificates
  add column if not exists grading_system text;

alter table public.certificates
  add column if not exists grade_result text;

alter table public.certificates
  add column if not exists completion_status text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'certificates_completion_status_check'
      and conrelid = 'public.certificates'::regclass
  ) then
    alter table public.certificates
      add constraint certificates_completion_status_check
      check (completion_status in ('passed', 'pursuing', 'partial'));
  end if;
end
$$;

commit;
