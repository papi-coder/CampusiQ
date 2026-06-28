/*
# CampusIQ AI — Core Schema for KsTU

Full multi-tenant university platform for Kumasi Technical University (KsTU).
Supports students, lecturers, HODs, and admins with role-based access.

## New Tables
1. profiles — extends auth.users with role, full_name, student_id, programme_id
2. faculties — KsTU's 7 faculties
3. programmes — degree programmes under each faculty
4. courses — courses under each programme
5. enrollments — student course enrollment tracking
6. lecturers — lecturer profiles
7. timetable_slots — weekly class schedule
8. hostels — campus hostels
9. marketplace_listings — student marketplace items
10. jobs — job/internship opportunities in Ghana
11. exams — virtual classroom exams
12. exam_questions — questions per exam
13. exam_submissions — student submissions with scores
14. attendance_sessions — attendance sessions
15. attendance_records — per-student attendance
16. results — grading results
17. fees — fee tracking
18. notifications — in-app notifications
19. cv_profiles — CV builder data
20. alumni_stories — alumni network
21. reminders — deadline reminders

## Security
- RLS enabled on every table.
- Profiles: owner read/update; staff read all.
- Academic data: students read own; staff read all.
- Public catalog: readable by all authenticated.
- Write access restricted to admins/staff.
*/

-- ============ PROFILES ============
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student','lecturer','admin','hod')),
  student_id text,
  programme_id uuid,
  phone text,
  avatar_url text,
  level text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own_or_staff" ON public.profiles;
CREATE POLICY "profiles_select_own_or_staff" ON public.profiles FOR SELECT
  TO authenticated USING (auth.uid() = id OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_insert_self" ON public.profiles;
CREATE POLICY "profiles_insert_self" ON public.profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

-- ============ FACULTIES ============
CREATE TABLE IF NOT EXISTS public.faculties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  short_name text,
  description text,
  icon text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.faculties ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "faculties_read_all" ON public.faculties;
CREATE POLICY "faculties_read_all" ON public.faculties FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "faculties_admin_write" ON public.faculties;
CREATE POLICY "faculties_admin_write" ON public.faculties FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));
DROP POLICY IF EXISTS "faculties_admin_update" ON public.faculties;
CREATE POLICY "faculties_admin_update" ON public.faculties FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));

-- ============ PROGRAMMES ============
CREATE TABLE IF NOT EXISTS public.programmes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id uuid REFERENCES public.faculties(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text,
  degree_type text,
  duration text,
  description text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.programmes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "programmes_read_all" ON public.programmes;
CREATE POLICY "programmes_read_all" ON public.programmes FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "programmes_admin_write" ON public.programmes;
CREATE POLICY "programmes_admin_write" ON public.programmes FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));
DROP POLICY IF EXISTS "programmes_admin_update" ON public.programmes;
CREATE POLICY "programmes_admin_update" ON public.programmes FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));

-- ============ LECTURERS ============
CREATE TABLE IF NOT EXISTS public.lecturers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  title text,
  department text,
  email text,
  avatar_url text,
  bio text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.lecturers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "lecturers_read_all" ON public.lecturers;
CREATE POLICY "lecturers_read_all" ON public.lecturers FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "lecturers_admin_write" ON public.lecturers;
CREATE POLICY "lecturers_admin_write" ON public.lecturers FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));
DROP POLICY IF EXISTS "lecturers_admin_update" ON public.lecturers;
CREATE POLICY "lecturers_admin_update" ON public.lecturers FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));

-- ============ COURSES ============
CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  programme_id uuid REFERENCES public.programmes(id) ON DELETE CASCADE,
  code text NOT NULL,
  title text NOT NULL,
  credits int NOT NULL DEFAULT 3,
  level text,
  semester text,
  lecturer_id uuid REFERENCES public.lecturers(id),
  prerequisites text,
  syllabus text,
  description text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "courses_read_all" ON public.courses;
CREATE POLICY "courses_read_all" ON public.courses FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "courses_admin_write" ON public.courses;
CREATE POLICY "courses_admin_write" ON public.courses FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "courses_admin_update" ON public.courses;
CREATE POLICY "courses_admin_update" ON public.courses FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));

-- ============ ENROLLMENTS ============
CREATE TABLE IF NOT EXISTS public.enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'enrolled' CHECK (status IN ('enrolled','completed','dropped','interested')),
  enrolled_at timestamptz DEFAULT now(),
  UNIQUE(student_id, course_id)
);
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "enrollments_select_own_or_staff" ON public.enrollments;
CREATE POLICY "enrollments_select_own_or_staff" ON public.enrollments FOR SELECT
  TO authenticated USING (auth.uid() = student_id OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "enrollments_insert_own" ON public.enrollments;
CREATE POLICY "enrollments_insert_own" ON public.enrollments FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = student_id);
DROP POLICY IF EXISTS "enrollments_update_own" ON public.enrollments;
CREATE POLICY "enrollments_update_own" ON public.enrollments FOR UPDATE
  TO authenticated USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);
DROP POLICY IF EXISTS "enrollments_delete_own" ON public.enrollments;
CREATE POLICY "enrollments_delete_own" ON public.enrollments FOR DELETE
  TO authenticated USING (auth.uid() = student_id);

-- ============ TIMETABLE SLOTS ============
CREATE TABLE IF NOT EXISTS public.timetable_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  lecturer_id uuid REFERENCES public.lecturers(id),
  day_of_week int NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time text NOT NULL,
  end_time text NOT NULL,
  venue text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.timetable_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "timetable_read_all" ON public.timetable_slots;
CREATE POLICY "timetable_read_all" ON public.timetable_slots FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "timetable_staff_write" ON public.timetable_slots;
CREATE POLICY "timetable_staff_write" ON public.timetable_slots FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "timetable_staff_update" ON public.timetable_slots;
CREATE POLICY "timetable_staff_update" ON public.timetable_slots FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "timetable_staff_delete" ON public.timetable_slots;
CREATE POLICY "timetable_staff_delete" ON public.timetable_slots FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));

-- ============ HOSTELS ============
CREATE TABLE IF NOT EXISTS public.hostels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  location text,
  price_per_year numeric,
  rooms_available int,
  amenities text[],
  image_url text,
  rating numeric DEFAULT 0,
  contact text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.hostels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "hostels_read_all" ON public.hostels;
CREATE POLICY "hostels_read_all" ON public.hostels FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "hostels_admin_write" ON public.hostels;
CREATE POLICY "hostels_admin_write" ON public.hostels FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));
DROP POLICY IF EXISTS "hostels_admin_update" ON public.hostels;
CREATE POLICY "hostels_admin_update" ON public.hostels FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));
DROP POLICY IF EXISTS "hostels_admin_delete" ON public.hostels;
CREATE POLICY "hostels_admin_delete" ON public.hostels FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));

-- ============ MARKETPLACE ============
CREATE TABLE IF NOT EXISTS public.marketplace_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  price numeric NOT NULL,
  category text,
  condition text,
  image_url text,
  contact text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.marketplace_listings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "marketplace_read_all" ON public.marketplace_listings;
CREATE POLICY "marketplace_read_all" ON public.marketplace_listings FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "marketplace_insert_own" ON public.marketplace_listings;
CREATE POLICY "marketplace_insert_own" ON public.marketplace_listings FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = seller_id);
DROP POLICY IF EXISTS "marketplace_update_own" ON public.marketplace_listings;
CREATE POLICY "marketplace_update_own" ON public.marketplace_listings FOR UPDATE
  TO authenticated USING (auth.uid() = seller_id) WITH CHECK (auth.uid() = seller_id);
DROP POLICY IF EXISTS "marketplace_delete_own" ON public.marketplace_listings;
CREATE POLICY "marketplace_delete_own" ON public.marketplace_listings FOR DELETE
  TO authenticated USING (auth.uid() = seller_id);

-- ============ JOBS ============
CREATE TABLE IF NOT EXISTS public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company text NOT NULL,
  role text NOT NULL,
  location text,
  salary_range text,
  type text,
  deadline date,
  description text,
  requirements text,
  course_id uuid REFERENCES public.courses(id),
  apply_link text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "jobs_read_all" ON public.jobs;
CREATE POLICY "jobs_read_all" ON public.jobs FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "jobs_admin_write" ON public.jobs;
CREATE POLICY "jobs_admin_write" ON public.jobs FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "jobs_admin_update" ON public.jobs;
CREATE POLICY "jobs_admin_update" ON public.jobs FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "jobs_admin_delete" ON public.jobs;
CREATE POLICY "jobs_admin_delete" ON public.jobs FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));

-- ============ EXAMS ============
CREATE TABLE IF NOT EXISTS public.exams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  duration_minutes int DEFAULT 60,
  due_date timestamptz,
  total_marks int DEFAULT 100,
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "exams_read_all" ON public.exams;
CREATE POLICY "exams_read_all" ON public.exams FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "exams_staff_write" ON public.exams;
CREATE POLICY "exams_staff_write" ON public.exams FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "exams_staff_update" ON public.exams;
CREATE POLICY "exams_staff_update" ON public.exams FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "exams_staff_delete" ON public.exams;
CREATE POLICY "exams_staff_delete" ON public.exams FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));

-- ============ EXAM QUESTIONS ============
CREATE TABLE IF NOT EXISTS public.exam_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid REFERENCES public.exams(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  option_a text, option_b text, option_c text, option_d text,
  correct_answer text,
  marks int DEFAULT 1,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.exam_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "exam_questions_read_all" ON public.exam_questions;
CREATE POLICY "exam_questions_read_all" ON public.exam_questions FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "exam_questions_staff_write" ON public.exam_questions;
CREATE POLICY "exam_questions_staff_write" ON public.exam_questions FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "exam_questions_staff_update" ON public.exam_questions;
CREATE POLICY "exam_questions_staff_update" ON public.exam_questions FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "exam_questions_staff_delete" ON public.exam_questions;
CREATE POLICY "exam_questions_staff_delete" ON public.exam_questions FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));

-- ============ EXAM SUBMISSIONS ============
CREATE TABLE IF NOT EXISTS public.exam_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id uuid REFERENCES public.exams(id) ON DELETE CASCADE,
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  answers jsonb,
  score numeric,
  submitted_at timestamptz DEFAULT now(),
  UNIQUE(exam_id, student_id)
);
ALTER TABLE public.exam_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "submissions_select_own_or_staff" ON public.exam_submissions;
CREATE POLICY "submissions_select_own_or_staff" ON public.exam_submissions FOR SELECT
  TO authenticated USING (auth.uid() = student_id OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "submissions_insert_own" ON public.exam_submissions;
CREATE POLICY "submissions_insert_own" ON public.exam_submissions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = student_id);
DROP POLICY IF EXISTS "submissions_staff_update" ON public.exam_submissions;
CREATE POLICY "submissions_staff_update" ON public.exam_submissions FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));

-- ============ ATTENDANCE SESSIONS ============
CREATE TABLE IF NOT EXISTS public.attendance_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  session_date date NOT NULL,
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.attendance_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "attendance_sessions_read_all" ON public.attendance_sessions;
CREATE POLICY "attendance_sessions_read_all" ON public.attendance_sessions FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "attendance_sessions_staff_write" ON public.attendance_sessions;
CREATE POLICY "attendance_sessions_staff_write" ON public.attendance_sessions FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "attendance_sessions_staff_delete" ON public.attendance_sessions;
CREATE POLICY "attendance_sessions_staff_delete" ON public.attendance_sessions FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));

-- ============ ATTENDANCE RECORDS ============
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid REFERENCES public.attendance_sessions(id) ON DELETE CASCADE,
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('present','absent','late')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(session_id, student_id)
);
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "attendance_records_select_own_or_staff" ON public.attendance_records;
CREATE POLICY "attendance_records_select_own_or_staff" ON public.attendance_records FOR SELECT
  TO authenticated USING (auth.uid() = student_id OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "attendance_records_staff_write" ON public.attendance_records;
CREATE POLICY "attendance_records_staff_write" ON public.attendance_records FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "attendance_records_staff_update" ON public.attendance_records;
CREATE POLICY "attendance_records_staff_update" ON public.attendance_records FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));

-- ============ RESULTS ============
CREATE TABLE IF NOT EXISTS public.results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  ca_score numeric DEFAULT 0,
  exam_score numeric DEFAULT 0,
  total_score numeric GENERATED ALWAYS AS (ca_score + exam_score) STORED,
  grade text,
  semester text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(student_id, course_id)
);
ALTER TABLE public.results ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "results_select_own_or_staff" ON public.results;
CREATE POLICY "results_select_own_or_staff" ON public.results FOR SELECT
  TO authenticated USING (auth.uid() = student_id OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "results_staff_write" ON public.results;
CREATE POLICY "results_staff_write" ON public.results FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));
DROP POLICY IF EXISTS "results_staff_update" ON public.results;
CREATE POLICY "results_staff_update" ON public.results FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));

-- ============ FEES ============
CREATE TABLE IF NOT EXISTS public.fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  description text NOT NULL,
  amount numeric NOT NULL,
  amount_paid numeric DEFAULT 0,
  due_date date,
  status text DEFAULT 'unpaid' CHECK (status IN ('paid','unpaid','partial','overdue')),
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.fees ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fees_select_own_or_staff" ON public.fees;
CREATE POLICY "fees_select_own_or_staff" ON public.fees FOR SELECT
  TO authenticated USING (auth.uid() = student_id OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));
DROP POLICY IF EXISTS "fees_staff_write" ON public.fees;
CREATE POLICY "fees_staff_write" ON public.fees FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));
DROP POLICY IF EXISTS "fees_staff_update" ON public.fees;
CREATE POLICY "fees_staff_update" ON public.fees FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));
DROP POLICY IF EXISTS "fees_staff_delete" ON public.fees;
CREATE POLICY "fees_staff_delete" ON public.fees FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));

-- ============ NOTIFICATIONS ============
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text,
  type text,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "notifications_staff_insert" ON public.notifications;
CREATE POLICY "notifications_staff_insert" ON public.notifications FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod','lecturer')));

-- ============ CV PROFILES ============
CREATE TABLE IF NOT EXISTS public.cv_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  skills text[],
  experience jsonb,
  education jsonb,
  projects jsonb,
  summary text,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(student_id)
);
ALTER TABLE public.cv_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cv_select_own" ON public.cv_profiles;
CREATE POLICY "cv_select_own" ON public.cv_profiles FOR SELECT
  TO authenticated USING (auth.uid() = student_id);
DROP POLICY IF EXISTS "cv_insert_own" ON public.cv_profiles;
CREATE POLICY "cv_insert_own" ON public.cv_profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = student_id);
DROP POLICY IF EXISTS "cv_update_own" ON public.cv_profiles;
CREATE POLICY "cv_update_own" ON public.cv_profiles FOR UPDATE
  TO authenticated USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

-- ============ ALUMNI STORIES ============
CREATE TABLE IF NOT EXISTS public.alumni_stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  programme text,
  graduation_year int,
  job_title text,
  company text,
  story text,
  advice text,
  contact text,
  avatar_url text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.alumni_stories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "alumni_read_all" ON public.alumni_stories;
CREATE POLICY "alumni_read_all" ON public.alumni_stories FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "alumni_admin_write" ON public.alumni_stories;
CREATE POLICY "alumni_admin_write" ON public.alumni_stories FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));
DROP POLICY IF EXISTS "alumni_admin_update" ON public.alumni_stories;
CREATE POLICY "alumni_admin_update" ON public.alumni_stories FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin','hod')));

-- ============ REMINDERS ============
CREATE TABLE IF NOT EXISTS public.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  deadline date NOT NULL,
  type text,
  related_id uuid,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reminders_select_own" ON public.reminders;
CREATE POLICY "reminders_select_own" ON public.reminders FOR SELECT
  TO authenticated USING (auth.uid() = student_id);
DROP POLICY IF EXISTS "reminders_insert_own" ON public.reminders;
CREATE POLICY "reminders_insert_own" ON public.reminders FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = student_id);
DROP POLICY IF EXISTS "reminders_delete_own" ON public.reminders;
CREATE POLICY "reminders_delete_own" ON public.reminders FOR DELETE
  TO authenticated USING (auth.uid() = student_id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_courses_programme ON public.courses(programme_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_student ON public.enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course ON public.enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_timetable_course ON public.timetable_slots(course_id);
CREATE INDEX IF NOT EXISTS idx_results_student ON public.results(student_id);
CREATE INDEX IF NOT EXISTS idx_fees_student ON public.fees(student_id);
CREATE INDEX IF NOT EXISTS idx_jobs_course ON public.jobs(course_id);
CREATE INDEX IF NOT EXISTS idx_attendance_session ON public.attendance_records(session_id);
