import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Alert, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { Clock, CheckCircle2, AlertCircle, ChevronRight, BookOpen, X } from 'lucide-react-native';
import type { Exam, ExamQuestion, ExamSubmission, AttendanceSession, AttendanceRecord, Enrollment } from '@/lib/supabase';

export default function ClassroomScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [submissions, setSubmissions] = useState<Record<string, ExamSubmission>>({});
  const [attendanceSessions, setAttendanceSessions] = useState<AttendanceSession[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      setError('');
      const enrollRes = await supabase.from('enrollments').select('course_id').eq('student_id', profile.id).eq('status', 'enrolled');
      const courseIds = enrollRes.data?.map((e: any) => e.course_id) || [];

      if (courseIds.length === 0) { setExams([]); return; }

      const [examsRes, subRes, attSessRes] = await Promise.all([
        supabase.from('exams').select('*, course:courses(*)').in('course_id', courseIds).order('due_date'),
        supabase.from('exam_submissions').select('*').eq('student_id', profile.id),
        supabase.from('attendance_sessions').select('*, course:courses(*)').in('course_id', courseIds).order('session_date', { ascending: false }).limit(10),
      ]);

      if (examsRes.data) setExams(examsRes.data as Exam[]);
      if (subRes.data) {
        const map: Record<string, ExamSubmission> = {};
        subRes.data.forEach((s: any) => { map[s.exam_id] = s; });
        setSubmissions(map);
      }
      if (attSessRes.data) {
        setAttendanceSessions(attSessRes.data as AttendanceSession[]);
        const sessIds = attSessRes.data.map((s: any) => s.id);
        if (sessIds.length > 0) {
          const attRes = await supabase.from('attendance_records').select('*').eq('student_id', profile.id).in('session_id', sessIds);
          if (attRes.data) setAttendanceRecords(attRes.data as AttendanceRecord[]);
        }
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => { load(); }, [load]);

  const openExam = async (exam: Exam) => {
    setActiveExam(exam);
    setAnswers({});
    const qRes = await supabase.from('exam_questions').select('*').eq('exam_id', exam.id);
    if (qRes.data) setQuestions(qRes.data as ExamQuestion[]);
  };

  const submitExam = async () => {
    if (!profile || !activeExam) return;
    setSubmitting(true);
    let score = 0;
    questions.forEach(q => {
      if (answers[q.id] === q.correct_answer) score += q.marks;
    });
    const totalMarks = questions.reduce((s, q) => s + q.marks, 0);
    const percentage = totalMarks > 0 ? (score / totalMarks) * 100 : 0;

    await supabase.from('exam_submissions').upsert({
      exam_id: activeExam.id,
      student_id: profile.id,
      answers,
      score: percentage,
    });

    setSubmitting(false);
    setActiveExam(null);
    Alert.alert('Exam Submitted!', `You scored ${percentage.toFixed(1)}%`);
    load();
  };

  if (loading) return <ParticleBackground><LoadingState label="Loading classroom..." /></ParticleBackground>;
  if (error) return <ParticleBackground><ErrorState message={error} onRetry={load} /></ParticleBackground>;

  const presentCount = attendanceRecords.filter(r => r.status === 'present').length;
  const attendanceRate = attendanceRecords.length > 0 ? (presentCount / attendanceRecords.length) * 100 : 0;

  return (
    <ParticleBackground>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.primary[400]} />}
      >
        <FadeIn>
          <Text style={styles.pageTitle}>Virtual Classroom</Text>
          <Text style={styles.pageSubtitle}>Exams, attendance, and assessments</Text>
        </FadeIn>

        {/* Attendance Summary */}
        <FadeIn delay={100}>
          <GlassCard style={styles.attendanceCard} gradient>
            <View style={styles.attendanceRow}>
              <View style={styles.attendanceRing}>
                <Text style={styles.attendancePct}>{attendanceRate.toFixed(0)}%</Text>
              </View>
              <View style={{ flex: 1, marginLeft: Spacing.lg }}>
                <Text style={styles.attendanceTitle}>Attendance Rate</Text>
                <Text style={styles.attendanceSubtext}>{presentCount} of {attendanceRecords.length} sessions attended</Text>
                <Badge label={attendanceRate >= 75 ? 'Good' : 'At Risk'} color={attendanceRate >= 75 ? 'success' : 'warning'} />
              </View>
            </View>
          </GlassCard>
        </FadeIn>

        {/* Exams */}
        <FadeIn delay={200}>
          <SectionHeader title="Exams & Assessments" subtitle={`${exams.length} available`} />
        </FadeIn>

        {exams.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <Text style={styles.emptyText}>No exams available yet.</Text>
          </GlassCard>
        ) : (
          <View style={{ gap: Spacing.sm }}>
            {exams.map((exam, idx) => {
              const submission = submissions[exam.id];
              const daysLeft = exam.due_date ? Math.ceil((new Date(exam.due_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0;
              return (
                <FadeIn key={exam.id} delay={idx * 50}>
                  <GlassCard style={styles.examCard} padding={Spacing.md}>
                    <View style={styles.examHeader}>
                      <View style={styles.examIcon}>
                        <BookOpen color={Colors.primary[400]} size={18} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.examCourse}>{exam.course?.code}</Text>
                        <Text style={styles.examTitle}>{exam.title}</Text>
                      </View>
                      {submission ? (
                        <Badge label={`${submission.score?.toFixed(0) || '0'}%`} color={(submission.score ?? 0) >= 50 ? 'success' : 'error'} />
                      ) : daysLeft < 0 ? (
                        <Badge label="Overdue" color="error" />
                      ) : (
                        <Badge label={`${daysLeft}d left`} color={daysLeft > 3 ? 'success' : 'warning'} />
                      )}
                    </View>
                    {exam.description && <Text style={styles.examDesc}>{exam.description}</Text>}
                    <View style={styles.examMeta}>
                      <View style={styles.metaItem}><Clock color={Colors.neutral[600]} size={12} /><Text style={styles.metaText}>{exam.duration_minutes} min</Text></View>
                      <View style={styles.metaItem}><CheckCircle2 color={Colors.neutral[600]} size={12} /><Text style={styles.metaText}>{exam.total_marks} marks</Text></View>
                    </View>
                    {submission ? (
                      <View style={styles.submittedBox}>
                        <CheckCircle2 color={Colors.success[400]} size={16} />
                        <Text style={styles.submittedText}>Submitted — Score: {submission.score?.toFixed(1)}%</Text>
                      </View>
                    ) : daysLeft >= 0 ? (
                      <NeonButton title="Start Exam" onPress={() => openExam(exam)} variant="primary" style={{ marginTop: Spacing.sm }} />
                    ) : (
                      <View style={styles.submittedBox}>
                        <AlertCircle color={Colors.error[400]} size={16} />
                        <Text style={[styles.submittedText, { color: Colors.error[400] }]}>Deadline passed</Text>
                      </View>
                    )}
                  </GlassCard>
                </FadeIn>
              );
            })}
          </View>
        )}

        {/* Recent Attendance */}
        {attendanceSessions.length > 0 && (
          <FadeIn delay={300}>
            <SectionHeader title="Recent Attendance" subtitle="Latest class sessions" />
            <View style={{ gap: Spacing.sm }}>
              {attendanceSessions.slice(0, 5).map((session) => {
                const record = attendanceRecords.find(r => r.session_id === session.id);
                return (
                  <GlassCard key={session.id} style={styles.attRow} padding={Spacing.md}>
                    <View style={styles.examIcon}>
                      <BookOpen color={Colors.secondary[400]} size={16} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.examCourse}>{session.course?.code}</Text>
                      <Text style={styles.attDate}>{new Date(session.session_date).toLocaleDateString()}</Text>
                    </View>
                    {record ? (
                      <Badge label={record.status} color={record.status === 'present' ? 'success' : record.status === 'late' ? 'warning' : 'error'} size="sm" />
                    ) : (
                      <Badge label="Not marked" color="neutral" size="sm" />
                    )}
                  </GlassCard>
                );
              })}
            </View>
          </FadeIn>
        )}
      </ScrollView>

      {/* Exam Modal */}
      <Modal visible={!!activeExam} animationType="slide" onRequestClose={() => setActiveExam(null)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>{activeExam?.title}</Text>
              <Text style={styles.modalSubtitle}>{activeExam?.course?.code} • {activeExam?.duration_minutes} min</Text>
            </View>
            <TouchableOpacity onPress={() => setActiveExam(null)}>
              <X color={Colors.neutral[800]} size={24} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 100 }}>
            {questions.length === 0 ? (
              <Text style={styles.noQuestions}>No questions in this exam yet.</Text>
            ) : (
              questions.map((q, i) => (
                <View key={q.id} style={styles.questionBox}>
                  <Text style={styles.questionText}>{i + 1}. {q.question_text}</Text>
                  {(['option_a', 'option_b', 'option_c', 'option_d'] as const).map((opt) => {
                    const val = q[opt];
                    if (!val) return null;
                    return (
                      <TouchableOpacity
                        key={opt}
                        onPress={() => setAnswers(prev => ({ ...prev, [q.id]: val }))}
                        style={[styles.optionBtn, answers[q.id] === val && styles.optionBtnActive]}
                      >
                        <Text style={[styles.optionText, answers[q.id] === val && styles.optionTextActive]}>{val}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))
            )}
          </ScrollView>
          {questions.length > 0 && (
            <View style={styles.modalFooter}>
              <NeonButton title="Submit Exam" onPress={submitExam} loading={submitting} />
            </View>
          )}
        </View>
      </Modal>
    </ParticleBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, paddingTop: Spacing.xl, gap: Spacing.lg },
  pageTitle: { color: Colors.neutral[950], fontSize: FontSizes.xxl, fontWeight: '800' },
  pageSubtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 4 },
  attendanceCard: {},
  attendanceRow: { flexDirection: 'row', alignItems: 'center' },
  attendanceRing: { width: 70, height: 70, borderRadius: 35, backgroundColor: Colors.success[400] + '30', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: Colors.success[400] },
  attendancePct: { color: Colors.success[400], fontSize: FontSizes.xl, fontWeight: '800' },
  attendanceTitle: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '700' },
  attendanceSubtext: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 2, marginBottom: Spacing.xs },
  emptyCard: { alignItems: 'center', padding: Spacing.xl },
  emptyText: { color: Colors.neutral[700], fontSize: FontSizes.sm, textAlign: 'center' },
  examCard: { gap: Spacing.xs },
  examHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  examIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  examCourse: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  examTitle: { color: Colors.neutral[950], fontSize: FontSizes.md, fontWeight: '600', marginTop: 2 },
  examDesc: { color: Colors.neutral[700], fontSize: FontSizes.sm, lineHeight: 18 },
  examMeta: { flexDirection: 'row', gap: Spacing.lg, marginTop: Spacing.xs },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: Colors.neutral[600], fontSize: FontSizes.xs },
  submittedBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, borderRadius: Radius.md, backgroundColor: Colors.success[400] + '15' },
  submittedText: { color: Colors.success[400], fontSize: FontSizes.sm, fontWeight: '600' },
  attRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  attDate: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2 },
  modalContainer: { flex: 1, backgroundColor: Colors.neutral[50] },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg, paddingTop: Spacing.xxl, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  modalTitle: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '700' },
  modalSubtitle: { color: Colors.neutral[600], fontSize: FontSizes.sm, marginTop: 2 },
  noQuestions: { color: Colors.neutral[700], fontSize: FontSizes.md, textAlign: 'center', marginTop: Spacing.xxl },
  questionBox: { marginBottom: Spacing.lg },
  questionText: { color: Colors.neutral[950], fontSize: FontSizes.md, fontWeight: '600', marginBottom: Spacing.sm },
  optionBtn: { padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border, marginBottom: Spacing.sm },
  optionBtnActive: { backgroundColor: Colors.primary[400] + '20', borderColor: Colors.primary[400] },
  optionText: { color: Colors.neutral[800], fontSize: FontSizes.sm },
  optionTextActive: { color: Colors.primary[400], fontWeight: '600' },
  modalFooter: { padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.glass.border },
});
