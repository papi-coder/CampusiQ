import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, StatCard, SectionHeader, Badge, LoadingState, ErrorState, FadeIn } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { LinearGradient } from 'expo-linear-gradient';
import { TrendingUp, Award, Flame, BookOpen, Clock, AlertCircle, ChevronRight, GraduationCap } from 'lucide-react-native';
import type { Enrollment, Result, Fee, Exam } from '@/lib/supabase';

export default function DashboardScreen() {
  const { profile } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [fees, setFees] = useState<Fee[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!profile) return;
    try {
      setError('');
      const [enrollRes, resultsRes, feesRes, examsRes] = await Promise.all([
        supabase.from('enrollments').select('*, course:courses(*)').eq('student_id', profile.id),
        supabase.from('results').select('*, course:courses(*)').eq('student_id', profile.id),
        supabase.from('fees').select('*').eq('student_id', profile.id),
        supabase.from('exams').select('*, course:courses(*)').order('due_date', { ascending: true }).limit(5),
      ]);

      if (enrollRes.data) setEnrollments(enrollRes.data as Enrollment[]);
      if (resultsRes.data) setResults(resultsRes.data as Result[]);
      if (feesRes.data) setFees(feesRes.data as Fee[]);
      if (examsRes.data) setExams(examsRes.data as Exam[]);
    } catch (e: any) {
      setError(e.message || 'Failed to load data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => { loadData(); }, [loadData]);

  const activeEnrollments = enrollments.filter(e => e.status === 'enrolled');
  const completedCourses = enrollments.filter(e => e.status === 'completed');
  const gpa = calculateGPA(results);
  const totalCredits = activeEnrollments.reduce((sum, e) => sum + (e.course?.credits || 0), 0);
  const unpaidFees = fees.filter(f => f.status !== 'paid');
  const upcomingExams = exams.filter(e => e.due_date && new Date(e.due_date) > new Date());

  if (loading) return <ParticleBackground><LoadingState label="Loading your dashboard..." /></ParticleBackground>;
  if (error) return <ParticleBackground><ErrorState message={error} onRetry={loadData} /></ParticleBackground>;

  return (
    <ParticleBackground>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} tintColor={Colors.primary[400]} />}
      >
        {/* Header */}
        <FadeIn>
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>Welcome back,</Text>
              <Text style={styles.name}>{profile?.full_name?.split(' ')[0] || 'Scholar'}</Text>
              <Text style={styles.studentId}>{profile?.student_id || 'KsTU Student'}</Text>
            </View>
            <LinearGradient colors={[Colors.primary[400], Colors.secondary[400]]} style={styles.avatar}>
              <GraduationCap color="#fff" size={24} />
            </LinearGradient>
          </View>
        </FadeIn>

        {/* GPA Ring */}
        <FadeIn delay={100}>
          <GlassCard style={styles.gpaCard} gradient>
            <View style={styles.gpaRow}>
              <View style={styles.gpaRing}>
                <LinearGradient colors={[Colors.primary[400], Colors.secondary[400]]} style={styles.gpaRingInner}>
                  <Text style={styles.gpaValue}>{gpa.toFixed(2)}</Text>
                  <Text style={styles.gpaLabel}>GPA</Text>
                </LinearGradient>
              </View>
              <View style={{ flex: 1, marginLeft: Spacing.lg }}>
                <Text style={styles.gpaTitle}>Academic Performance</Text>
                <Text style={styles.gpaSubtitle}>{completedCourses.length} courses completed</Text>
                <Text style={styles.gpaSubtitle}>{totalCredits} credit hours this semester</Text>
                <View style={{ marginTop: Spacing.sm }}>
                  <Badge label={gpa >= 3.5 ? 'First Class' : gpa >= 2.5 ? 'Good Standing' : 'Needs Improvement'} color={gpa >= 3.5 ? 'success' : gpa >= 2.5 ? 'primary' : 'warning'} />
                </View>
              </View>
            </View>
          </GlassCard>
        </FadeIn>

        {/* Stats Grid */}
        <FadeIn delay={200}>
          <View style={styles.statsGrid}>
            <StatCard label="Credit Hours" value={totalCredits} icon={<BookOpen color={Colors.primary[400]} size={18} />} color="primary" />
            <StatCard label="Courses" value={activeEnrollments.length} icon={<GraduationCap color={Colors.secondary[400]} size={18} />} color="secondary" />
            <StatCard label="Completed" value={completedCourses.length} icon={<Award color={Colors.success[400]} size={18} />} color="success" />
            <StatCard label="Streak" value="12" icon={<Flame color={Colors.warning[400]} size={18} />} color="warning" />
          </View>
        </FadeIn>

        {/* My Courses */}
        <FadeIn delay={300}>
          <SectionHeader title="My Courses" subtitle={`${activeEnrollments.length} active enrollments`} />
          {activeEnrollments.length === 0 ? (
            <GlassCard style={styles.emptyCard}>
              <Text style={styles.emptyText}>No active enrollments. Browse programmes to enroll.</Text>
            </GlassCard>
          ) : (
            <View style={{ gap: Spacing.sm }}>
              {activeEnrollments.slice(0, 4).map((en) => (
                <CourseRow key={en.id} code={en.course?.code || ''} title={en.course?.title || ''} credits={en.course?.credits || 0} />
              ))}
            </View>
          )}
        </FadeIn>

        {/* Upcoming Exams */}
        {upcomingExams.length > 0 && (
          <FadeIn delay={400}>
            <SectionHeader title="Upcoming Exams" subtitle="Virtual classroom assessments" />
            <View style={{ gap: Spacing.sm }}>
              {upcomingExams.slice(0, 3).map((exam) => (
                <ExamRow key={exam.id} title={exam.title} course={exam.course?.code || ''} dueDate={exam.due_date || ''} />
              ))}
            </View>
          </FadeIn>
        )}

        {/* Fees Alert */}
        {unpaidFees.length > 0 && (
          <FadeIn delay={500}>
            <GlassCard style={styles.alertCard}>
              <View style={styles.alertRow}>
                <AlertCircle color={Colors.warning[400]} size={20} />
                <View style={{ flex: 1, marginLeft: Spacing.md }}>
                  <Text style={styles.alertTitle}>{unpaidFees.length} unpaid fee(s)</Text>
                  <Text style={styles.alertText}>Total outstanding: GHS {unpaidFees.reduce((s, f) => s + (f.amount - f.amount_paid), 0).toFixed(2)}</Text>
                </View>
              </View>
            </GlassCard>
          </FadeIn>
        )}
      </ScrollView>
    </ParticleBackground>
  );
}

function CourseRow({ code, title, credits }: { code: string; title: string; credits: number }) {
  return (
    <GlassCard style={styles.courseRow} padding={Spacing.md}>
      <View style={styles.courseIcon}>
        <BookOpen color={Colors.primary[400]} size={18} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.courseCode}>{code}</Text>
        <Text style={styles.courseTitle} numberOfLines={1}>{title}</Text>
      </View>
      <Badge label={`${credits} cr`} color="primary" size="sm" />
    </GlassCard>
  );
}

function ExamRow({ title, course, dueDate }: { title: string; course: string; dueDate: string }) {
  const daysLeft = Math.ceil((new Date(dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return (
    <GlassCard style={styles.courseRow} padding={Spacing.md}>
      <View style={[styles.courseIcon, { backgroundColor: Colors.warning[400] + '20' }]}>
        <Clock color={Colors.warning[400]} size={18} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.courseCode}>{course}</Text>
        <Text style={styles.courseTitle} numberOfLines={1}>{title}</Text>
      </View>
      <Badge label={daysLeft > 0 ? `${daysLeft}d left` : 'Overdue'} color={daysLeft > 3 ? 'success' : 'error'} size="sm" />
    </GlassCard>
  );
}

function calculateGPA(results: Result[]): number {
  if (results.length === 0) return 0;
  const gradePoints: Record<string, number> = { 'A+': 4.0, 'A': 4.0, 'B+': 3.5, 'B': 3.0, 'C+': 2.5, 'C': 2.0, 'D': 1.5, 'F': 0 };
  let totalPoints = 0;
  let totalCourses = 0;
  for (const r of results) {
    const gp = r.grade ? (gradePoints[r.grade] ?? 0) : Math.min(4, (r.total_score / 100) * 4);
    totalPoints += gp;
    totalCourses++;
  }
  return totalCourses > 0 ? totalPoints / totalCourses : 0;
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, gap: Spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: Spacing.xl },
  greeting: { color: Colors.neutral[700], fontSize: FontSizes.md },
  name: { color: Colors.neutral[950], fontSize: FontSizes.xxl, fontWeight: '800' },
  studentId: { color: Colors.secondary[400], fontSize: FontSizes.sm, marginTop: 2 },
  avatar: { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center' },
  gpaCard: { marginBottom: 0 },
  gpaRow: { flexDirection: 'row', alignItems: 'center' },
  gpaRing: { width: 100, height: 100, borderRadius: 50, padding: 4, backgroundColor: Colors.neutral[100] },
  gpaRingInner: { flex: 1, borderRadius: 46, justifyContent: 'center', alignItems: 'center' },
  gpaValue: { color: '#fff', fontSize: FontSizes.xxl, fontWeight: '800' },
  gpaLabel: { color: '#fff', fontSize: FontSizes.xs, opacity: 0.8 },
  gpaTitle: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '700' },
  gpaSubtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 2 },
  statsGrid: { flexDirection: 'row', gap: Spacing.sm },
  emptyCard: { alignItems: 'center', padding: Spacing.xl },
  emptyText: { color: Colors.neutral[700], fontSize: FontSizes.sm, textAlign: 'center' },
  courseRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  courseIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  courseCode: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  courseTitle: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600', marginTop: 2 },
  alertCard: { borderWidth: 1, borderColor: Colors.warning[400] + '40' },
  alertRow: { flexDirection: 'row', alignItems: 'center' },
  alertTitle: { color: Colors.warning[400], fontSize: FontSizes.md, fontWeight: '700' },
  alertText: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 2 },
});
