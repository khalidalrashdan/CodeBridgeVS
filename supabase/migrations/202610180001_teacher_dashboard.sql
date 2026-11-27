alter type public.account_role add value if not exists 'teacher';

create or replace function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
  requested_name text := trim(new.raw_user_meta_data ->> 'display_name');
begin
  if requested_role is null or requested_role not in ('student', 'parent', 'teacher') then
    raise exception 'Account role must be student, parent, or teacher';
  end if;
  if requested_name is null or char_length(requested_name) not between 1 and 100 then
    raise exception 'A display name is required';
  end if;

  insert into public.profiles (id, display_name, role)
  values (new.id, requested_name, requested_role::public.account_role);
  return new;
end;
$$;

create table public.teacher_student_links (
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  linked_at timestamptz not null default now(),
  primary key (teacher_id, student_id),
  check (teacher_id <> student_id)
);

create table public.teacher_link_codes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  code_hash bytea not null unique,
  expires_at timestamptz not null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);

create index teacher_link_codes_teacher_id_idx on public.teacher_link_codes (teacher_id);

create function public.is_teacher_of(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.teacher_student_links link
    where link.teacher_id = (select auth.uid())
      and link.student_id = p_student_id
  );
$$;

create function public.create_teacher_link_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  code text := encode(extensions.gen_random_bytes(4), 'hex');
begin
  if not exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role::text = 'teacher'
  ) then
    raise exception 'Only a teacher can create a student invite code';
  end if;

  update public.teacher_link_codes
  set redeemed_at = now()
  where teacher_id = (select auth.uid()) and redeemed_at is null;

  insert into public.teacher_link_codes (teacher_id, code_hash, expires_at)
  values (
    (select auth.uid()),
    extensions.digest(code, 'sha256'),
    now() + interval '30 minutes'
  );
  return code;
end;
$$;

create function public.claim_teacher_link_code(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  linked_teacher_id uuid;
begin
  if not exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role::text = 'student'
  ) then
    raise exception 'Only a student account can use a teacher invite code';
  end if;

  select teacher_id into linked_teacher_id
  from public.teacher_link_codes
  where code_hash = extensions.digest(lower(trim(p_code)), 'sha256')
    and redeemed_at is null
    and expires_at > now()
  for update;

  if linked_teacher_id is null then
    raise exception 'Invite code is invalid, expired, or already used';
  end if;

  update public.teacher_link_codes
  set redeemed_at = now()
  where code_hash = extensions.digest(lower(trim(p_code)), 'sha256');

  insert into public.teacher_student_links (teacher_id, student_id)
  values (linked_teacher_id, (select auth.uid()))
  on conflict do nothing;

  return linked_teacher_id;
end;
$$;

alter table public.teacher_student_links enable row level security;
alter table public.teacher_link_codes enable row level security;
grant select on public.teacher_student_links to authenticated;

drop policy "Users can read their own profile or linked student profiles" on public.profiles;
create policy "Users can read their own profile or linked student profiles"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_parent_of(id) or public.is_teacher_of(id));

create policy "Teachers and linked students can read their roster links"
  on public.teacher_student_links for select to authenticated
  using (teacher_id = (select auth.uid()) or student_id = (select auth.uid()));

drop policy "Students and linked parents can read progress" on public.student_progress;
create policy "Students, linked parents, and teachers can read progress"
  on public.student_progress for select to authenticated
  using (
    student_id = (select auth.uid())
    or public.is_parent_of(student_id)
    or public.is_teacher_of(student_id)
  );

drop policy "Users can read their enrollments or linked student enrollments" on public.course_enrollments;
create policy "Users can read their enrollments or linked student enrollments"
  on public.course_enrollments for select to authenticated
  using (
    student_id = (select auth.uid())
    or public.is_parent_of(student_id)
    or public.is_teacher_of(student_id)
  );

revoke all on public.teacher_link_codes from public, anon, authenticated;
revoke all on function public.is_teacher_of(uuid) from public, anon;
grant execute on function public.is_teacher_of(uuid) to authenticated;
revoke all on function public.create_teacher_link_code() from public, anon;
grant execute on function public.create_teacher_link_code() to authenticated;
revoke all on function public.claim_teacher_link_code(text) from public, anon;
grant execute on function public.claim_teacher_link_code(text) to authenticated;
