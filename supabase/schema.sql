-- SMART KKA - skema awal Supabase
-- Jalankan SQL ini di Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'siswa' check (role in ('admin','guru','siswa')),
  class_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  class_name text not null default 'Kelas 5',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  class_name text not null default 'Kelas 5',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  score numeric(5,2),
  teacher_comment text,
  created_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  class_name text not null default 'Kelas 5',
  duration integer not null default 30 check (duration > 0),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  question text not null,
  options jsonb not null,
  correct_index integer not null check (correct_index between 0 and 3),
  order_no integer not null default 1
);

create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score numeric(5,2) not null default 0,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.materials enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.exams enable row level security;
alter table public.questions enable row level security;
alter table public.exam_attempts enable row level security;

-- Helper function to check teacher/admin role.
create or replace function public.is_teacher()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin','guru')) $$;

create policy "profiles read own or teacher" on public.profiles for select to authenticated
using (id = auth.uid() or public.is_teacher());
create policy "teachers manage profiles" on public.profiles for all to authenticated
using (public.is_teacher()) with check (public.is_teacher());

create policy "authenticated read materials" on public.materials for select to authenticated using (true);
create policy "teachers manage materials" on public.materials for all to authenticated
using (public.is_teacher()) with check (public.is_teacher());

create policy "authenticated read assignments" on public.assignments for select to authenticated using (true);
create policy "teachers manage assignments" on public.assignments for all to authenticated
using (public.is_teacher()) with check (public.is_teacher());

create policy "students read own submissions teachers read all" on public.submissions for select to authenticated
using (student_id = auth.uid() or public.is_teacher());
create policy "students submit own work" on public.submissions for insert to authenticated
with check (student_id = auth.uid());
create policy "teachers grade submissions" on public.submissions for update to authenticated
using (public.is_teacher()) with check (public.is_teacher());

create policy "authenticated read exams" on public.exams for select to authenticated using (true);
create policy "teachers manage exams" on public.exams for all to authenticated
using (public.is_teacher()) with check (public.is_teacher());
create policy "authenticated read questions" on public.questions for select to authenticated using (true);
create policy "teachers manage questions" on public.questions for all to authenticated
using (public.is_teacher()) with check (public.is_teacher());

create policy "students read own attempts teachers read all" on public.exam_attempts for select to authenticated
using (student_id = auth.uid() or public.is_teacher());
create policy "students submit own attempts" on public.exam_attempts for insert to authenticated
with check (student_id = auth.uid());

-- Storage bucket for submitted student files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-submissions', 'student-submissions', false, 10485760,
  array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation','image/jpeg','image/png'])
on conflict (id) do nothing;

create policy "students upload into own folder" on storage.objects for insert to authenticated
with check (bucket_id = 'student-submissions' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "students and teachers read submissions" on storage.objects for select to authenticated
using (bucket_id = 'student-submissions' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_teacher()));
