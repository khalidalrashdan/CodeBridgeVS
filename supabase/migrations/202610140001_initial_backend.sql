create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create type public.account_role as enum ('student', 'parent');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 100),
  role public.account_role not null,
  created_at timestamptz not null default now()
);

create function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
  requested_name text := trim(new.raw_user_meta_data ->> 'display_name');
begin
  if requested_role is null or requested_role not in ('student', 'parent') then
    raise exception 'Account role must be student or parent';
  end if;
  if requested_name is null or char_length(requested_name) not between 1 and 100 then
    raise exception 'A display name is required';
  end if;

  insert into public.profiles (id, display_name, role)
  values (new.id, requested_name, requested_role::public.account_role);
  return new;
end;
$$;

create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function public.create_profile_for_auth_user();

create table public.parent_student_links (
  parent_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  linked_at timestamptz not null default now(),
  primary key (parent_id, student_id),
  check (parent_id <> student_id)
);

create table public.parent_link_codes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  code_hash bytea not null unique,
  expires_at timestamptz not null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);

create index parent_link_codes_student_id_idx on public.parent_link_codes (student_id);

create table public.student_progress (
  student_id uuid primary key references public.profiles (id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  streak integer not null default 0 check (streak >= 0),
  completed_ids jsonb not null default '[]'::jsonb check (jsonb_typeof(completed_ids) = 'array'),
  updated_at timestamptz not null default now()
);

create table public.course_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  course_id text not null check (course_id in ('html', 'css', 'php', 'js', 'java')),
  course_name text not null,
  course_color text not null,
  status text not null default 'active' check (status in ('active', 'cancelled')),
  created_at timestamptz not null default now(),
  unique (student_id, course_id)
);

create table public.tutors (
  id text primary key,
  display_name text not null,
  specialty text not null,
  available_days integer[] not null,
  available_times time[] not null
);

insert into public.tutors (id, display_name, specialty, available_days, available_times) values
  ('aisha', 'Aisha Rahman', 'Web development', array[1, 3, 5], array['09:00'::time, '14:00'::time, '17:30'::time]),
  ('daniel', 'Daniel Joseph', 'Programming foundations', array[2, 4, 6], array['10:00'::time, '13:30'::time, '18:00'::time]),
  ('priya', 'Priya Nair', 'Full-stack development', array[1, 4, 6], array['08:30'::time, '12:00'::time, '14:00'::time, '16:00'::time]);

create table public.tutoring_bookings (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  course_id text not null check (course_id in ('html', 'css', 'php', 'js', 'java')),
  tutor_id text not null references public.tutors (id),
  session_date date not null,
  session_time time not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  created_at timestamptz not null default now()
);

create unique index tutoring_bookings_student_slot_unique
  on public.tutoring_bookings (student_id, session_date, session_time)
  where status = 'confirmed';

create unique index tutoring_bookings_student_course_unique
  on public.tutoring_bookings (student_id, course_id)
  where status = 'confirmed';

create table public.demo_checkouts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  contact_email text not null,
  course_ids text[] not null,
  tutoring_session_count integer not null default 0 check (tutoring_session_count between 0 and 5),
  amount_bhd numeric(8, 3) not null check (amount_bhd >= 0),
  checkout_status text not null default 'demo_complete' check (checkout_status = 'demo_complete'),
  created_at timestamptz not null default now()
);

create unique index tutoring_bookings_tutor_slot_unique
  on public.tutoring_bookings (tutor_id, session_date, session_time)
  where status = 'confirmed';

create function public.is_parent_of(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.parent_student_links link
    where link.parent_id = (select auth.uid())
      and link.student_id = p_student_id
  );
$$;

create function public.create_parent_link_code()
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
    where id = (select auth.uid()) and role = 'student'
  ) then
    raise exception 'Only a student can create a parent link code';
  end if;

  update public.parent_link_codes
  set redeemed_at = now()
  where student_id = (select auth.uid()) and redeemed_at is null;

  insert into public.parent_link_codes (student_id, code_hash, expires_at)
  values (
    (select auth.uid()),
    extensions.digest(code, 'sha256'),
    now() + interval '30 minutes'
  );
  return code;
end;
$$;

create function public.claim_parent_link_code(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  linked_student_id uuid;
begin
  if not exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'parent'
  ) then
    raise exception 'Only a parent account can use a link code';
  end if;

  select student_id into linked_student_id
  from public.parent_link_codes
  where code_hash = extensions.digest(lower(trim(p_code)), 'sha256')
    and redeemed_at is null
    and expires_at > now()
  for update;

  if linked_student_id is null then
    raise exception 'Link code is invalid, expired, or already used';
  end if;

  update public.parent_link_codes
  set redeemed_at = now()
  where code_hash = extensions.digest(lower(trim(p_code)), 'sha256');

  insert into public.parent_student_links (parent_id, student_id)
  values ((select auth.uid()), linked_student_id)
  on conflict do nothing;

  return linked_student_id;
end;
$$;

create function public.save_student_progress(p_xp integer, p_streak integer, p_completed_ids jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'student'
  ) then
    raise exception 'Only a student can save learning progress';
  end if;
  if p_xp < 0 or p_streak < 0 or jsonb_typeof(p_completed_ids) is distinct from 'array' then
    raise exception 'Invalid learning progress';
  end if;
  if jsonb_array_length(p_completed_ids) > 1000 then
    raise exception 'Invalid learning progress';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(p_completed_ids) as completed(value)
    where jsonb_typeof(completed.value) <> 'string'
       or length(completed.value #>> '{}') > 120
  ) then
    raise exception 'Invalid completed lesson id';
  end if;

  insert into public.student_progress (student_id, xp, streak, completed_ids, updated_at)
  values ((select auth.uid()), p_xp, p_streak, p_completed_ids, now())
  on conflict (student_id) do update
  set xp = excluded.xp,
      streak = excluded.streak,
      completed_ids = excluded.completed_ids,
      updated_at = excluded.updated_at;
end;
$$;

create function public.enroll_courses(p_courses jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'student'
  ) then
    raise exception 'Only a student can enroll in courses';
  end if;
  if jsonb_typeof(p_courses) is distinct from 'array' then
    raise exception 'Choose one or more courses';
  end if;
  if jsonb_array_length(p_courses) not between 1 and 5 then
    raise exception 'Choose one or more courses';
  end if;

  insert into public.course_enrollments (student_id, course_id, course_name, course_color)
  select
    (select auth.uid()),
    course.value ->> 'id',
    case course.value ->> 'id'
      when 'html' then 'HTML'
      when 'css' then 'CSS'
      when 'php' then 'PHP'
      when 'js' then 'JavaScript'
      when 'java' then 'Java'
    end,
    case course.value ->> 'id'
      when 'html' then '#e44d26'
      when 'css' then '#2965f1'
      when 'php' then '#777bb3'
      when 'js' then '#c9a400'
      when 'java' then '#e76f00'
    end
  from jsonb_array_elements(p_courses) as course(value)
  where course.value ->> 'id' in ('html', 'css', 'php', 'js', 'java')
  on conflict (student_id, course_id) do update
  set course_name = excluded.course_name,
      course_color = excluded.course_color,
      status = 'active';

  if (select count(*) from jsonb_array_elements(p_courses)) <>
     (select count(*) from jsonb_array_elements(p_courses) as course(value) where course.value ->> 'id' in ('html', 'css', 'php', 'js', 'java')) then
    raise exception 'Invalid course selection';
  end if;
  if (select count(distinct course.value ->> 'id') from jsonb_array_elements(p_courses) as course(value)) <> jsonb_array_length(p_courses) then
    raise exception 'Duplicate courses are not allowed';
  end if;
end;
$$;

create function public.book_tutoring_sessions(p_sessions jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  session jsonb;
  session_date date;
  session_time time;
  tutor_days integer[];
  tutor_times time[];
begin
  if not exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'student'
  ) then
    raise exception 'Only a student can book tutoring';
  end if;
  if jsonb_typeof(p_sessions) is distinct from 'array' then
    raise exception 'Invalid tutoring sessions';
  end if;
  if jsonb_array_length(p_sessions) > 5 then
    raise exception 'Invalid tutoring sessions';
  end if;

  for session in select value from jsonb_array_elements(p_sessions)
  loop
    if session ->> 'course_id' not in ('html', 'css', 'php', 'js', 'java') then
      raise exception 'Invalid course';
    end if;
    if not exists (
      select 1 from public.course_enrollments
      where student_id = (select auth.uid())
        and course_id = session ->> 'course_id'
        and status = 'active'
    ) then
      raise exception 'Tutoring requires an active course enrollment';
    end if;

    session_date := (session ->> 'date')::date;
    session_time := (session ->> 'time')::time;
    select available_days, available_times into tutor_days, tutor_times
    from public.tutors where id = session ->> 'tutor_id';
    if tutor_days is null
       or extract(dow from session_date)::integer <> all(tutor_days)
       or not (session_time = any(tutor_times)) then
      raise exception 'The selected tutor is not available at that date and time';
    end if;
    if session_date <= current_date or session_date > current_date + 21 then
      raise exception 'Choose a date within the next 21 days';
    end if;

    insert into public.tutoring_bookings
      (student_id, course_id, tutor_id, session_date, session_time)
    values (
      (select auth.uid()),
      session ->> 'course_id',
      session ->> 'tutor_id',
      session_date,
      session_time
    );
  end loop;
exception
  when unique_violation then
    raise exception 'That time is no longer available. Choose a different date or time.';
end;
$$;

create function public.complete_demo_checkout(p_courses jsonb, p_sessions jsonb, p_contact_email text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  checkout_id uuid;
  course_count integer;
  tutoring_count integer;
begin
  if not exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'student'
  ) then
    raise exception 'Only a student can complete checkout';
  end if;
  if p_contact_email is null or p_contact_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Enter a valid contact email';
  end if;
  if jsonb_typeof(p_courses) is distinct from 'array'
     or jsonb_typeof(p_sessions) is distinct from 'array' then
    raise exception 'Invalid checkout selection';
  end if;
  if jsonb_array_length(p_courses) not between 1 and 5
     or jsonb_array_length(p_sessions) > 5 then
    raise exception 'Invalid checkout selection';
  end if;

  course_count := jsonb_array_length(p_courses);
  tutoring_count := jsonb_array_length(p_sessions);
  if (select count(distinct course.value ->> 'id') from jsonb_array_elements(p_courses) as course(value)) <> course_count
     or (select count(distinct session.value ->> 'course_id') from jsonb_array_elements(p_sessions) as session(value)) <> tutoring_count
     or exists (
       select 1
       from jsonb_array_elements(p_sessions) as session(value)
       where not exists (
         select 1 from jsonb_array_elements(p_courses) as course(value)
         where course.value ->> 'id' = session.value ->> 'course_id'
       )
     ) then
    raise exception 'Invalid checkout selection';
  end if;

  perform public.enroll_courses(p_courses);
  perform public.book_tutoring_sessions(p_sessions);

  insert into public.demo_checkouts (
    student_id,
    contact_email,
    course_ids,
    tutoring_session_count,
    amount_bhd
  )
  select
    (select auth.uid()),
    trim(p_contact_email),
    array(select course.value ->> 'id' from jsonb_array_elements(p_courses) as course(value)),
    tutoring_count,
    (course_count * 25) + (tutoring_count * 10)
  returning id into checkout_id;

  return checkout_id;
end;
$$;

alter table public.profiles enable row level security;
alter table public.parent_student_links enable row level security;
alter table public.parent_link_codes enable row level security;
alter table public.student_progress enable row level security;
alter table public.course_enrollments enable row level security;
alter table public.tutors enable row level security;
alter table public.tutoring_bookings enable row level security;
alter table public.demo_checkouts enable row level security;

grant select on public.profiles to authenticated;
grant select on public.parent_student_links to authenticated;
grant select on public.student_progress to authenticated;
grant select on public.course_enrollments to authenticated;
grant select on public.tutors to authenticated;
grant select on public.tutoring_bookings to authenticated;
grant select on public.demo_checkouts to authenticated;

create policy "Users can read their own profile or linked student profiles"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_parent_of(id));

create policy "Parents can read their links"
  on public.parent_student_links for select to authenticated
  using (parent_id = (select auth.uid()));

create policy "Students and linked parents can read progress"
  on public.student_progress for select to authenticated
  using (student_id = (select auth.uid()) or public.is_parent_of(student_id));

create policy "Users can read their enrollments or linked student enrollments"
  on public.course_enrollments for select to authenticated
  using (student_id = (select auth.uid()) or public.is_parent_of(student_id));

create policy "Authenticated users can read tutors"
  on public.tutors for select to authenticated
  using (true);

create policy "Students and linked parents can read tutoring bookings"
  on public.tutoring_bookings for select to authenticated
  using (student_id = (select auth.uid()) or public.is_parent_of(student_id));

create policy "Students and linked parents can read checkout history"
  on public.demo_checkouts for select to authenticated
  using (student_id = (select auth.uid()) or public.is_parent_of(student_id));

revoke all on public.parent_link_codes from anon, authenticated;
revoke all on function public.is_parent_of(uuid) from public, anon;
grant execute on function public.is_parent_of(uuid) to authenticated;
revoke all on function public.create_parent_link_code() from public, anon;
grant execute on function public.create_parent_link_code() to authenticated;
revoke all on function public.claim_parent_link_code(text) from public, anon;
grant execute on function public.claim_parent_link_code(text) to authenticated;
revoke all on function public.save_student_progress(integer, integer, jsonb) from public, anon;
grant execute on function public.save_student_progress(integer, integer, jsonb) to authenticated;
revoke all on function public.enroll_courses(jsonb) from public, anon;
revoke all on function public.book_tutoring_sessions(jsonb) from public, anon;
revoke all on function public.complete_demo_checkout(jsonb, jsonb, text) from public, anon;
grant execute on function public.complete_demo_checkout(jsonb, jsonb, text) to authenticated;
