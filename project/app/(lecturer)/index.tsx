import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn, StatCard } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { LinearGradient } from 'expo-linear-gradient';
import { BookOpen, Users, FileText, LogOut, ChevronRight, Plus, X, GraduationCap } from 'lucide-react-native';
import type { Course, Exam, Enrollment, Profile } from '@/lib/supabase';

export default function LecturerHome() {
  const { profile, signOut } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      setError('');
      // Get courses where this lecturer is assigned (by matching lecturer profile to lecturers table by name)
      // Since lecturer_id on courses references lecturers table, we need to find courses
      // For simplicity, get all courses and let lecturer see ones they teach
      const { data: lectData } = await supabase.from('lecturers').select('id').ilike('name', `%${profile.full_name.split(' ').slice(-1)[0]}%`).maybeSingle();
      let courseQuery = supabase.from('courses').select('*').order('code');
      if (lectData) {
        courseQuery = supabase.from('courses').select('*').eq('lecturer_id', lectData.id).order('code');
      }
      const courseRes = await courseQuery;
      if (courseRes.data) setCourses(courseRes.data as Course[]);

      const courseIds = courseRes.data?.map((c: any) => c.id) || [];
      if (courseIds.length > 0) {
        const [examRes, enrollRes] = await Promise.all([
          supabase.from('exams').select('*, course:courses(*)').in('course_id', courseIds).order('created_at', { ascending: false }),
          supabase.from('enrollments').select('*, course:courses(*)').in('course_id', courseIds).eq('status', 'enrolled'),
        ]);
        if (examRes.data) setExams(examRes.data as Exam[]);
        if (enrollRes.data) setEnrollments(enrollRes.data as Enrollment[]);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <ParticleBackground><LoadingState label="Loading lecturer portal..." /></ParticleBackground>;
  if (error) return <ParticleBackground><ErrorState message={error} onRetry={load} /></ParticleBackground>;

  return (
    <ParticleBackground>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.primary[400]} />}
      >
        <FadeIn>
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>Lecturer Portal</Text>
              <Text style={styles.name}>{profile?.full_name}</Text>
            </View>
            <LinearGradient colors={[Colors.primary[400], Colors.secondary[400]]} style={styles.avatar}>
              <GraduationCap color="#fff" size={24} />
            </LinearGradient>
          </View>
        </FadeIn>

        <FadeIn delay={100}>
          <View style={styles.statsGrid}>
            <StatCard label="My Courses" value={courses.length} icon={<BookOpen color={Colors.primary[400]} size={18} />} color="primary" />
            <StatCard label="Students" value={enrollments.length} icon={<Users color={Colors.secondary[400]} size={18} />} color="secondary" />
            <StatCard label="Exams" value={exams.length} icon={<FileText color={Colors.success[400]} size={18} />} color="success" />
          </View>
        </FadeIn>

        <FadeIn delay={200}>
          <SectionHeader title="My Courses" subtitle="Courses you teach" />
        </FadeIn>

        {courses.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <BookOpen color={Colors.neutral[600]} size={32} />
            <Text style={styles.emptyText}>No courses assigned to you yet.</Text>
            <Text style={styles.emptySubtext}>Contact an admin to be assigned to courses.</Text>
          </GlassCard>
        ) : (
          <View style={{ gap: Spacing.sm }}>
            {courses.map((course, idx) => {
              const courseEnrollments = enrollments.filter(e => e.course_id === course.id);
              const courseExams = exams.filter(e => e.course_id === course.id);
              return (
                <FadeIn key={course.id} delay={idx * 50}>
                  <GlassCard style={styles.courseCard} padding={Spacing.md}>
                    <View style={styles.courseHeader}>
                      <View style={styles.courseIcon}><BookOpen color={Colors.primary[400]} size={18} /></View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.courseCode}>{course.code}</Text>
                        <Text style={styles.courseTitle}>{course.title}</Text>
                      </View>
                      <Badge label={`${course.credits} cr`} color="primary" size="sm" />
                    </View>
                    <View style={styles.courseMeta}>
                      <View style={styles.metaItem}><Users color={Colors.neutral[600]} size={12} /><Text style={styles.metaText}>{courseEnrollments.length} enrolled</Text></View>
                      <View style={styles.metaItem}><FileText color={Colors.neutral[600]} size={12} /><Text style={styles.metaText}>{courseExams.length} exams</Text></View>
                    </View>
                  </GlassCard>
                </FadeIn>
              );
            })}
          </View>
        )}

        <NeonButton title="Sign Out" onPress={signOut} variant="danger" icon={<LogOut color="#fff" size={18} />} style={{ marginTop: Spacing.lg }} />
      </ScrollView>
    </ParticleBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, paddingTop: Spacing.xl, gap: Spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { color: Colors.neutral[700], fontSize: FontSizes.md },
  name: { color: Colors.neutral[950], fontSize: FontSizes.xxl, fontWeight: '800' },
  avatar: { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center' },
  statsGrid: { flexDirection: 'row', gap: Spacing.sm },
  emptyCard: { alignItems: 'center', padding: Spacing.xxl, gap: Spacing.md },
  emptyText: { color: Colors.neutral[800], fontSize: FontSizes.md, fontWeight: '600', textAlign: 'center' },
  emptySubtext: { color: Colors.neutral[600], fontSize: FontSizes.sm, textAlign: 'center' },
  courseCard: { gap: Spacing.sm },
  courseHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  courseIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  courseCode: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  courseTitle: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600', marginTop: 2 },
  courseMeta: { flexDirection: 'row', gap: Spacing.lg },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: Colors.neutral[600], fontSize: FontSizes.xs },
});
