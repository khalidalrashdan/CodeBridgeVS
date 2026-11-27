drop policy if exists "Students and linked parents can read tutoring bookings" on public.tutoring_bookings;
create policy "Students, linked parents, and teachers can read tutoring bookings"
  on public.tutoring_bookings for select to authenticated
  using (
    student_id = (select auth.uid())
    or public.is_parent_of(student_id)
    or public.is_teacher_of(student_id)
  );

create table public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);

create index direct_messages_sender_created_idx
  on public.direct_messages (sender_id, created_at);
create index direct_messages_recipient_created_idx
  on public.direct_messages (recipient_id, created_at);

create function public.can_message(p_other_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles current_profile
    join public.profiles other_profile on other_profile.id = p_other_id
    where current_profile.id = (select auth.uid())
      and (
        (
          current_profile.role::text = 'teacher'
          and other_profile.role::text = 'student'
          and exists (
            select 1 from public.teacher_student_links link
            where link.teacher_id = current_profile.id
              and link.student_id = other_profile.id
          )
        )
        or (
          current_profile.role::text = 'student'
          and other_profile.role::text = 'teacher'
          and exists (
            select 1 from public.teacher_student_links link
            where link.teacher_id = other_profile.id
              and link.student_id = current_profile.id
          )
        )
        or (
          current_profile.role::text = 'teacher'
          and other_profile.role::text = 'parent'
          and exists (
            select 1
            from public.teacher_student_links teacher_link
            join public.parent_student_links parent_link
              on parent_link.student_id = teacher_link.student_id
            where teacher_link.teacher_id = current_profile.id
              and parent_link.parent_id = other_profile.id
          )
        )
        or (
          current_profile.role::text = 'parent'
          and other_profile.role::text = 'teacher'
          and exists (
            select 1
            from public.parent_student_links parent_link
            join public.teacher_student_links teacher_link
              on teacher_link.student_id = parent_link.student_id
            where parent_link.parent_id = current_profile.id
              and teacher_link.teacher_id = other_profile.id
          )
        )
      )
  );
$$;

create function public.get_message_contacts()
returns table (id uuid, display_name text, role text)
language sql
stable
security definer
set search_path = ''
as $$
  select other_profile.id, other_profile.display_name, other_profile.role::text
  from public.profiles current_profile
  join public.profiles other_profile on other_profile.id <> current_profile.id
  where current_profile.id = (select auth.uid())
    and public.can_message(other_profile.id)
  order by other_profile.display_name;
$$;

alter table public.direct_messages enable row level security;
grant select, insert on public.direct_messages to authenticated;

create policy "Message participants can read messages"
  on public.direct_messages for select to authenticated
  using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));

create policy "Users can message approved contacts"
  on public.direct_messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and public.can_message(recipient_id)
  );

revoke all on function public.can_message(uuid) from public, anon;
grant execute on function public.can_message(uuid) to authenticated;
revoke all on function public.get_message_contacts() from public, anon;
grant execute on function public.get_message_contacts() to authenticated;
