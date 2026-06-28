import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, FadeIn, StatCard } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { BarChart3, Users, Award, TrendingUp, BookOpen } from 'lucide-react-native';
import type { Course, ExamSubmission, Enrollment, Result } from '@/lib/supabase';

export default function LecturerAnalyticsScreen() {
  const { profile } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      setError('');
      const { data: lectData } = await supabase.from('lecturers').select('id').ilike('name', `%${profile.full_name.split(' ').slice(-1)[0]}%`).maybeSingle();
      let courseQuery = supabase.from('courses').select('*').order('code');
      if (lectData) courseQuery = supabase.from('courses').select('*').eq('lecturer_id', lectData.id).order('code');
      const courseRes = await courseQuery;
      if (courseRes.data) setCourses(courseRes.data as Course[]);

      const courseIds = courseRes.data?.map((c: any) => c.id) || [];
      if (courseIds.length > 0) {
        const [enrollRes, resRes] = await Promise.all([
          supabase.from('enrollments').select('*').in('course_id', courseIds).eq('status', 'enrolled'),
          supabase.from('results').select('*').in('course_id', courseIds),
        ]);
        if (enrollRes.data) setEnrollments(enrollRes.data as Enrollment[]);
        if (resRes.data) setResults(resRes.data as Result[]);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <ParticleBackground><LoadingState label="Loading analytics..." /></ParticleBackground>;
  if (error) return <ParticleBackground><ErrorState message={error} onRetry={load} /></ParticleBackground>;

  const avgScore = results.length > 0 ? results.reduce((s, r) => s + r.total_score, 0) / results.length : 0;
  const passRate = results.length > 0 ? (results.filter(r => r.total_score >= 50).length / results.length) * 100 : 0;
  const topGrade = results.filter(r => r.grade?.startsWith('A')).length;

  return (
    <ParticleBackground>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.primary[400]} />}
      >
        <FadeIn>
          <Text style={styles.pageTitle}>Analytics Dashboard</Text>
          <Text style={styles.pageSubtitle}>Student performance insights</Text>
        </FadeIn>

        <FadeIn delay={100}>
          <View style={styles.statsGrid}>
            <StatCard label="Total Students" value={enrollments.length} icon={<Users color={Colors.primary[400]} size={18} />} color="primary" />
            <StatCard label="Avg Score" value={`${avgScore.toFixed(0)}%`} icon={<TrendingUp color={Colors.secondary[400]} size={18} />} color="secondary" />
            <StatCard label="Pass Rate" value={`${passRate.toFixed(0)}%`} icon={<Award color={Colors.success[400]} size={18} />} color="success" />
            <StatCard label="Top Grades" value={topGrade} icon={<Award color={Colors.warning[400]} size={18} />} color="warning" />
          </View>
        </FadeIn>

        <FadeIn delay={200}>
          <SectionHeader title="Course Performance" subtitle="Per-course breakdown" />
          <View style={{ gap: Spacing.sm }}>
            {courses.map((course, idx) => {
              const courseResults = results.filter(r => r.course_id === course.id);
              const courseEnrollments = enrollments.filter(e => e.course_id === course.id);
              const courseAvg = courseResults.length > 0 ? courseResults.reduce((s, r) => s + r.total_score, 0) / courseResults.length : 0;
              const coursePass = courseResults.length > 0 ? (courseResults.filter(r => r.total_score >= 50).length / courseResults.length) * 100 : 0;
              return (
                <GlassCard key={course.id} style={styles.courseCard} padding={Spacing.md}>
                  <View style={styles.courseHeader}>
                    <View style={styles.courseIcon}><BookOpen color={Colors.primary[400]} size={16} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.courseCode}>{course.code}</Text>
                      <Text style={styles.courseTitle} numberOfLines={1}>{course.title}</Text>
                    </View>
                  </View>
                  <View style={styles.metricRow}>
                    <View style={styles.metric}>
                      <Text style={styles.metricLabel}>Enrolled</Text>
                      <Text style={styles.metricValue}>{courseEnrollments.length}</Text>
                    </View>
                    <View style={styles.metric}>
                      <Text style={styles.metricLabel}>Graded</Text>
                      <Text style={styles.metricValue}>{courseResults.length}</Text>
                    </View>
                    <View style={styles.metric}>
                      <Text style={styles.metricLabel}>Average</Text>
                      <Text style={[styles.metricValue, { color: courseAvg >= 50 ? Colors.success[400] : Colors.error[400] }]}>{courseAvg.toFixed(0)}%</Text>
                    </View>
                    <View style={styles.metric}>
                      <Text style={styles.metricLabel}>Pass Rate</Text>
                      <Text style={[styles.metricValue, { color: coursePass >= 50 ? Colors.success[400] : Colors.warning[400] }]}>{coursePass.toFixed(0)}%</Text>
                    </View>
                  </View>
                  {/* Progress bar */}
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${coursePass}%`, backgroundColor: coursePass >= 75 ? Colors.success[400] : coursePass >= 50 ? Colors.warning[400] : Colors.error[400] }]} />
                  </View>
                </GlassCard>
              );
            })}
            {courses.length === 0 && (
              <GlassCard style={styles.emptyCard}>
                <BarChart3 color={Colors.neutral[600]} size={32} />
                <Text style={styles.emptyText}>No courses assigned yet.</Text>
              </GlassCard>
            )}
          </View>
        </FadeIn>
      </ScrollView>
    </ParticleBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, paddingTop: Spacing.xl, gap: Spacing.lg },
  pageTitle: { color: Colors.neutral[950], fontSize: FontSizes.xxl, fontWeight: '800' },
  pageSubtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 4 },
  statsGrid: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm },
  courseCard: { gap: Spacing.sm },
  courseHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  courseIcon: { width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  courseCode: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  courseTitle: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600', marginTop: 2 },
  metricRow: { flexDirection: 'row', justifyContent: 'space-between' },
  metric: { alignItems: 'center' },
  metricLabel: { color: Colors.neutral[600], fontSize: 10 },
  metricValue: { color: Colors.neutral[950], fontSize: FontSizes.md, fontWeight: '700', marginTop: 2 },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: Colors.neutral[100], overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  emptyCard: { alignItems: 'center', padding: Spacing.xxl, gap: Spacing.md },
  emptyText: { color: Colors.neutral[700], fontSize: FontSizes.sm, textAlign: 'center' },
});
