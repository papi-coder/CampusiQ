import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Alert, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { BookOpen, User, ChevronLeft, Download, CheckCircle2, PlusCircle, FileText } from 'lucide-react-native';
import type { Programme, Course, Lecturer, Enrollment, Job } from '@/lib/supabase';

export default function ProgrammeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useAuth();
  const [programme, setProgramme] = useState<Programme | null>(null);
  const [courses, setCourses] = useState<(Course & { lecturer?: Lecturer })[]>([]);
  const [enrollments, setEnrollments] = useState<Record<string, Enrollment>>({});
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setError('');
      const progRes = await supabase.from('programmes').select('*').eq('id', id).maybeSingle();
      const coursesRes = await supabase.from('courses').select('*, lecturer:lecturers(*)').eq('programme_id', id).order('level');
      const courseIds = coursesRes.data?.map((c: any) => c.id) || [];
      const jobsRes = courseIds.length > 0
        ? await supabase.from('jobs').select('*').in('course_id', courseIds).order('deadline')
        : { data: [], error: null };
      if (progRes.data) setProgramme(progRes.data as Programme);
      if (coursesRes.data) setCourses(coursesRes.data as any);
      if (jobsRes.data) setJobs(jobsRes.data as Job[]);

      if (profile) {
        const enrollRes = await supabase.from('enrollments').select('*').eq('student_id', profile.id).in('course_id', courseIds);
        if (enrollRes.data) {
          const map: Record<string, Enrollment> = {};
          enrollRes.data.forEach((e: any) => { map[e.course_id] = e; });
          setEnrollments(map);
        }
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id, profile]);

  useEffect(() => { load(); }, [load]);

  const toggleEnrollment = async (courseId: string, currentStatus?: string) => {
    if (!profile) return;
    if (currentStatus) {
      if (currentStatus === 'enrolled') {
        await supabase.from('enrollments').delete().eq('student_id', profile.id).eq('course_id', courseId);
      } else {
        await supabase.from('enrollments').update({ status: 'enrolled' }).eq('student_id', profile.id).eq('course_id', courseId);
      }
    } else {
      await supabase.from('enrollments').insert({ student_id: profile.id, course_id: courseId, status: 'enrolled' });
    }
    load();
  };

  if (loading) return <ParticleBackground><LoadingState label="Loading programme..." /></ParticleBackground>;
  if (error) return <ParticleBackground><ErrorState message={error} onRetry={load} /></ParticleBackground>;
  if (!programme) return <ParticleBackground><ErrorState message="Programme not found" /></ParticleBackground>;

  return (
    <ParticleBackground>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.primary[400]} />}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft color={Colors.primary[400]} size={20} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        <FadeIn>
          <GlassCard style={styles.headerCard} gradient>
            <Badge label={programme.code || ''} color="primary" />
            <Text style={styles.programmeName}>{programme.name}</Text>
            <Text style={styles.programmeDesc}>{programme.description}</Text>
            <View style={styles.metaRow}>
              {programme.degree_type && <Badge label={programme.degree_type} color="secondary" size="sm" />}
              {programme.duration && <Badge label={programme.duration} color="accent" size="sm" />}
            </View>
          </GlassCard>
        </FadeIn>

        <FadeIn delay={100}>
          <SectionHeader title="Courses" subtitle={`${courses.length} courses in this programme`} />
        </FadeIn>

        <View style={{ gap: Spacing.sm }}>
          {courses.map((course, idx) => {
            const enrollment = enrollments[course.id];
            const courseJobs = jobs.filter(j => j.course_id === course.id);
            return (
              <FadeIn key={course.id} delay={idx * 50}>
                <GlassCard style={styles.courseCard} padding={Spacing.md}>
                  <View style={styles.courseHeader}>
                    <View style={styles.courseIcon}>
                      <BookOpen color={Colors.primary[400]} size={18} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.courseCode}>{course.code}</Text>
                      <Text style={styles.courseTitle}>{course.title}</Text>
                    </View>
                    <Badge label={`${course.credits} cr`} color="primary" size="sm" />
                  </View>

                  {course.description && <Text style={styles.courseDesc}>{course.description}</Text>}

                  {/* Lecturer */}
                  {course.lecturer && (
                    <View style={styles.lecturerRow}>
                      <View style={styles.lecturerAvatar}>
                        <User color={Colors.secondary[400]} size={14} />
                      </View>
                      <View>
                        <Text style={styles.lecturerName}>{course.lecturer.title} {course.lecturer.name}</Text>
                        {course.lecturer.email && <Text style={styles.lecturerEmail}>{course.lecturer.email}</Text>}
                      </View>
                    </View>
                  )}

                  {/* Prerequisites */}
                  {course.prerequisites && course.prerequisites !== 'None' && (
                    <View style={styles.prereqRow}>
                      <Text style={styles.prereqLabel}>Prerequisites: </Text>
                      <Text style={styles.prereqText}>{course.prerequisites}</Text>
                    </View>
                  )}

                  {/* Syllabus */}
                  {course.syllabus && (
                    <View style={styles.syllabusBox}>
                      <View style={styles.syllabusHeader}>
                        <FileText color={Colors.accent[400]} size={14} />
                        <Text style={styles.syllabusTitle}>Syllabus</Text>
                      </View>
                      <Text style={styles.syllabusText}>{course.syllabus}</Text>
                    </View>
                  )}

                  {/* Jobs */}
                  {courseJobs.length > 0 && (
                    <View style={styles.jobsBox}>
                      <Text style={styles.jobsTitle}>Career Opportunities ({courseJobs.length})</Text>
                      {courseJobs.map(job => (
                        <View key={job.id} style={styles.jobItem}>
                          <Text style={styles.jobCompany}>{job.company}</Text>
                          <Text style={styles.jobRole}>{job.role}</Text>
                          {job.salary_range && <Text style={styles.jobSalary}>{job.salary_range}</Text>}
                          {job.apply_link && (
                            <TouchableOpacity onPress={() => Linking.openURL(job.apply_link!)}>
                              <Text style={styles.jobApply}>Apply now →</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Enrollment Button */}
                  <View style={{ marginTop: Spacing.md }}>
                    {enrollment?.status === 'enrolled' ? (
                      <NeonButton title="Enrolled — Tap to unenroll" onPress={() => toggleEnrollment(course.id, 'enrolled')} variant="ghost" icon={<CheckCircle2 color={Colors.success[400]} size={18} />} />
                    ) : enrollment?.status === 'completed' ? (
                      <View style={styles.completedBox}>
                        <CheckCircle2 color={Colors.success[400]} size={18} />
                        <Text style={styles.completedText}>Completed</Text>
                      </View>
                    ) : (
                      <NeonButton title="Enroll" onPress={() => toggleEnrollment(course.id)} variant="secondary" icon={<PlusCircle color="#fff" size={18} />} />
                    )}
                  </View>
                </GlassCard>
              </FadeIn>
            );
          })}
        </View>
      </ScrollView>
    </ParticleBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, paddingTop: Spacing.xl },
  backBtn: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md },
  backText: { color: Colors.primary[400], fontSize: FontSizes.md, marginLeft: 4 },
  headerCard: { marginBottom: Spacing.lg },
  programmeName: { color: Colors.neutral[950], fontSize: FontSizes.xl, fontWeight: '800', marginTop: Spacing.sm },
  programmeDesc: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: Spacing.sm, lineHeight: 20 },
  metaRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  courseCard: { gap: Spacing.sm },
  courseHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  courseIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  courseCode: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  courseTitle: { color: Colors.neutral[950], fontSize: FontSizes.md, fontWeight: '600', marginTop: 2 },
  courseDesc: { color: Colors.neutral[700], fontSize: FontSizes.sm, lineHeight: 18 },
  lecturerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.xs },
  lecturerAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.secondary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  lecturerName: { color: Colors.neutral[900], fontSize: FontSizes.sm, fontWeight: '600' },
  lecturerEmail: { color: Colors.neutral[600], fontSize: FontSizes.xs },
  prereqRow: { flexDirection: 'row', flexWrap: 'wrap' },
  prereqLabel: { color: Colors.neutral[600], fontSize: FontSizes.xs },
  prereqText: { color: Colors.warning[400], fontSize: FontSizes.xs, fontWeight: '600' },
  syllabusBox: { backgroundColor: Colors.neutral[100], borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.glass.border },
  syllabusHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  syllabusTitle: { color: Colors.accent[400], fontSize: FontSizes.xs, fontWeight: '700' },
  syllabusText: { color: Colors.neutral[700], fontSize: FontSizes.xs, lineHeight: 16 },
  jobsBox: { backgroundColor: Colors.success[400] + '10', borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.success[400] + '30' },
  jobsTitle: { color: Colors.success[400], fontSize: FontSizes.xs, fontWeight: '700', marginBottom: Spacing.xs },
  jobItem: { marginBottom: Spacing.sm },
  jobCompany: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '700' },
  jobRole: { color: Colors.neutral[800], fontSize: FontSizes.xs },
  jobSalary: { color: Colors.success[400], fontSize: FontSizes.xs, marginTop: 2 },
  jobApply: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '600', marginTop: 4 },
  completedBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: Radius.md, backgroundColor: Colors.success[400] + '15' },
  completedText: { color: Colors.success[400], fontSize: FontSizes.sm, fontWeight: '600' },
});
