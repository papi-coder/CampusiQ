import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export type UserRole = 'student' | 'lecturer' | 'admin' | 'hod';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  student_id: string | null;
  programme_id: string | null;
  phone: string | null;
  avatar_url: string | null;
  level: string | null;
  created_at: string;
}

export interface Faculty {
  id: string;
  name: string;
  short_name: string | null;
  description: string | null;
  icon: string | null;
}

export interface Programme {
  id: string;
  faculty_id: string;
  name: string;
  code: string | null;
  degree_type: string | null;
  duration: string | null;
  description: string | null;
}

export interface Lecturer {
  id: string;
  name: string;
  title: string | null;
  department: string | null;
  email: string | null;
  avatar_url: string | null;
  bio: string | null;
}

export interface Course {
  id: string;
  programme_id: string;
  code: string;
  title: string;
  credits: number;
  level: string | null;
  semester: string | null;
  lecturer_id: string | null;
  prerequisites: string | null;
  syllabus: string | null;
  description: string | null;
}

export interface Enrollment {
  id: string;
  student_id: string;
  course_id: string;
  status: 'enrolled' | 'completed' | 'dropped' | 'interested';
  enrolled_at: string;
  course?: Course;
}

export interface TimetableSlot {
  id: string;
  course_id: string;
  lecturer_id: string | null;
  day_of_week: number;
  start_time: string;
  end_time: string;
  venue: string | null;
  course?: Course;
}

export interface Hostel {
  id: string;
  name: string;
  location: string | null;
  price_per_year: number | null;
  rooms_available: number | null;
  amenities: string[] | null;
  image_url: string | null;
  rating: number | null;
  contact: string | null;
}

export interface MarketplaceListing {
  id: string;
  seller_id: string;
  title: string;
  description: string | null;
  price: number;
  category: string | null;
  condition: string | null;
  image_url: string | null;
  contact: string | null;
  created_at: string;
}

export interface Job {
  id: string;
  company: string;
  role: string;
  location: string | null;
  salary_range: string | null;
  type: string | null;
  deadline: string | null;
  description: string | null;
  requirements: string | null;
  course_id: string | null;
  apply_link: string | null;
}

export interface Exam {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  due_date: string | null;
  total_marks: number;
  created_by: string | null;
  course?: Course;
}

export interface ExamQuestion {
  id: string;
  exam_id: string;
  question_text: string;
  option_a: string | null;
  option_b: string | null;
  option_c: string | null;
  option_d: string | null;
  correct_answer: string | null;
  marks: number;
}

export interface ExamSubmission {
  id: string;
  exam_id: string;
  student_id: string;
  answers: Record<string, string> | null;
  score: number | null;
  submitted_at: string;
}

export interface AttendanceSession {
  id: string;
  course_id: string;
  session_date: string;
  created_by: string | null;
  course?: Course;
}

export interface AttendanceRecord {
  id: string;
  session_id: string;
  student_id: string;
  status: 'present' | 'absent' | 'late';
}

export interface Result {
  id: string;
  student_id: string;
  course_id: string;
  ca_score: number;
  exam_score: number;
  total_score: number;
  grade: string | null;
  semester: string | null;
  course?: Course;
}

export interface Fee {
  id: string;
  student_id: string;
  description: string;
  amount: number;
  amount_paid: number;
  due_date: string | null;
  status: 'paid' | 'unpaid' | 'partial' | 'overdue';
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  type: string | null;
  read: boolean;
  created_at: string;
}

export interface CvProfile {
  id: string;
  student_id: string;
  skills: string[] | null;
  experience: any[] | null;
  education: any[] | null;
  projects: any[] | null;
  summary: string | null;
  updated_at: string;
}

export interface AlumniStory {
  id: string;
  name: string;
  programme: string | null;
  graduation_year: number | null;
  job_title: string | null;
  company: string | null;
  story: string | null;
  advice: string | null;
  contact: string | null;
  avatar_url: string | null;
}

export interface Reminder {
  id: string;
  student_id: string;
  title: string;
  deadline: string;
  type: string | null;
  related_id: string | null;
}
