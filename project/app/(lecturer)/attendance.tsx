import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Modal, Alert } from 'react-native';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { CheckSquare, Plus, X, Users, Calendar, Check, X as XIcon, Clock } from 'lucide-react-native';
import type { Course, Enrollment, AttendanceSession, AttendanceRecord, Profile } from '@/lib/supabase';

export default function LecturerAttendanceScreen() {
  const { profile } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<(AttendanceSession & { course?: Course })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showSession, setShowSession] = useState<Course | null>(null);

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
        const sessRes = await supabase.from('attendance_sessions').select('*, course:courses(*)').in('course_id', courseIds).order('session_date', { ascending: false }).limit(20);
        if (sessRes.data) setSessions(sessRes.data as any);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <ParticleBackground><LoadingState label="Loading attendance..." /></ParticleBackground>;
  if (error) return <ParticleBackground><ErrorState message={error} onRetry={load} /></ParticleBackground>;

  return (
    <ParticleBackground>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.primary[400]} />}
      >
        <FadeIn>
          <Text style={styles.pageTitle}>Attendance</Text>
          <Text style={styles.pageSubtitle}>Take and track student attendance</Text>
        </FadeIn>

        <FadeIn delay={100}>
          <SectionHeader title="Take Attendance" subtitle="Select a course" />
          <View style={{ gap: Spacing.sm }}>
            {courses.map((course, idx) => (
              <TouchableOpacity key={course.id} onPress={() => setShowSession(course)}>
                <GlassCard style={styles.courseRow} padding={Spacing.md}>
                  <View style={styles.courseIcon}><CheckSquare color={Colors.primary[400]} size={18} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.courseCode}>{course.code}</Text>
                    <Text style={styles.courseTitle}>{course.title}</Text>
                  </View>
                  <Plus color={Colors.primary[400]} size={20} />
                </GlassCard>
              </TouchableOpacity>
            ))}
            {courses.length === 0 && (
              <GlassCard style={styles.emptyCard}><Text style={styles.emptyText}>No courses assigned.</Text></GlassCard>
            )}
          </View>
        </FadeIn>

        <FadeIn delay={200}>
          <SectionHeader title="Recent Sessions" subtitle={`${sessions.length} sessions`} />
          <View style={{ gap: Spacing.sm }}>
            {sessions.map((session, idx) => (
              <GlassCard key={session.id} style={styles.sessionRow} padding={Spacing.md}>
                <View style={styles.sessionIcon}><Calendar color={Colors.secondary[400]} size={16} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sessionCourse}>{session.course?.code}</Text>
                  <Text style={styles.sessionDate}>{new Date(session.session_date).toLocaleDateString()}</Text>
                </View>
                <Badge label="Completed" color="success" size="sm" />
              </GlassCard>
            ))}
            {sessions.length === 0 && (
              <GlassCard style={styles.emptyCard}><Text style={styles.emptyText}>No attendance sessions yet.</Text></GlassCard>
            )}
          </View>
        </FadeIn>
      </ScrollView>

      <TakeAttendanceModal course={showSession} profileId={profile?.id || ''} onClose={() => setShowSession(null)} onSave={load} />
    </ParticleBackground>
  );
}

function TakeAttendanceModal({ course, profileId, onClose, onSave }: { course: Course | null; profileId: string; onClose: () => void; onSave: () => void }) {
  const [enrollments, setEnrollments] = useState<(Enrollment & { student?: Profile })[]>([]);
  const [statuses, setStatuses] = useState<Record<string, 'present' | 'absent' | 'late'>>({});
  const [saving, setSaving] = useState(false);
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!course) return;
    const loadEnrollments = async () => {
      const { data } = await supabase.from('enrollments').select('*, student:profiles(*)').eq('course_id', course.id).eq('status', 'enrolled');
      if (data) {
        setEnrollments(data as any);
        const initial: Record<string, 'present' | 'absent' | 'late'> = {};
        data.forEach((e: any) => { initial[e.student_id] = 'present'; });
        setStatuses(initial);
      }
    };
    loadEnrollments();
  }, [course]);

  const handleSave = async () => {
    if (!course) return;
    setSaving(true);
    // Create session
    const { data: sessData } = await supabase.from('attendance_sessions').insert({
      course_id: course.id,
      session_date: sessionDate,
      created_by: profileId,
    }).select().single();

    if (sessData) {
      const records = Object.entries(statuses).map(([studentId, status]) => ({
        session_id: sessData.id,
        student_id: studentId,
        status,
      }));
      if (records.length > 0) {
        await supabase.from('attendance_records').insert(records);
      }
    }

    setSaving(false);
    onClose();
    onSave();
    Alert.alert('Success', 'Attendance saved successfully');
  };

  if (!course) return null;

  return (
    <Modal visible={!!course} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <View>
            <Text style={styles.modalTitle}>{course.code} - Attendance</Text>
            <Text style={styles.modalSubtitle}>{enrollments.length} students enrolled</Text>
          </View>
          <TouchableOpacity onPress={onClose}><X color={Colors.neutral[800]} size={24} /></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 100 }}>
          {enrollments.length === 0 ? (
            <Text style={styles.noStudents}>No students enrolled in this course.</Text>
          ) : (
            enrollments.map((en, i) => (
              <GlassCard key={en.id} style={styles.studentRow} padding={Spacing.md}>
                <View style={styles.studentNum}><Text style={styles.studentNumText}>{i + 1}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.studentName}>{en.student?.full_name}</Text>
                  <Text style={styles.studentId}>{en.student?.student_id || 'No ID'}</Text>
                </View>
                <View style={styles.statusRow}>
                  {(['present', 'late', 'absent'] as const).map(s => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => setStatuses(prev => ({ ...prev, [en.student_id]: s }))}
                      style={[styles.statusBtn, statuses[en.student_id] === s ? (s === 'present' ? { backgroundColor: Colors.success[400], borderColor: Colors.success[400] } : s === 'late' ? { backgroundColor: Colors.warning[400], borderColor: Colors.warning[400] } : { backgroundColor: Colors.error[400], borderColor: Colors.error[400] }) : {}]}
                    >
                      {s === 'present' && <Check size={14} color={statuses[en.student_id] === s ? '#fff' : Colors.success[400]} />}
                      {s === 'late' && <Clock size={14} color={statuses[en.student_id] === s ? '#fff' : Colors.warning[400]} />}
                      {s === 'absent' && <XIcon size={14} color={statuses[en.student_id] === s ? '#fff' : Colors.error[400]} />}
                    </TouchableOpacity>
                  ))}
                </View>
              </GlassCard>
            ))
          )}
        </ScrollView>
        {enrollments.length > 0 && (
          <View style={styles.modalFooter}>
            <NeonButton title="Save Attendance" onPress={handleSave} loading={saving} />
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, paddingTop: Spacing.xl, gap: Spacing.lg },
  pageTitle: { color: Colors.neutral[950], fontSize: FontSizes.xxl, fontWeight: '800' },
  pageSubtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 4 },
  courseRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  courseIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  courseCode: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  courseTitle: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600', marginTop: 2 },
  emptyCard: { alignItems: 'center', padding: Spacing.lg },
  emptyText: { color: Colors.neutral[700], fontSize: FontSizes.sm },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  sessionIcon: { width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.secondary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  sessionCourse: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600' },
  sessionDate: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2 },
  modalContainer: { flex: 1, backgroundColor: Colors.neutral[50] },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg, paddingTop: Spacing.xxl, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  modalTitle: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '700' },
  modalSubtitle: { color: Colors.neutral[600], fontSize: FontSizes.sm, marginTop: 2 },
  noStudents: { color: Colors.neutral[700], fontSize: FontSizes.md, textAlign: 'center', marginTop: Spacing.xxl },
  studentRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm },
  studentNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  studentNumText: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  studentName: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600' },
  studentId: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2 },
  statusRow: { flexDirection: 'row', gap: 6 },
  statusBtn: { width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border, justifyContent: 'center', alignItems: 'center' },
  modalFooter: { padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.glass.border },
});
