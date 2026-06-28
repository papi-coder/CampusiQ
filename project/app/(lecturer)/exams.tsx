import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn, Input } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { FileText, Plus, X, Clock, CheckCircle2, Trash2, Edit3, BookOpen } from 'lucide-react-native';
import type { Exam, ExamQuestion, Course } from '@/lib/supabase';

export default function LecturerExamsScreen() {
  const { profile } = useAuth();
  const [exams, setExams] = useState<(Exam & { course?: Course })[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [showQuestions, setShowQuestions] = useState<Exam | null>(null);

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
        const examRes = await supabase.from('exams').select('*, course:courses(*)').in('course_id', courseIds).order('created_at', { ascending: false });
        if (examRes.data) setExams(examRes.data as any);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id: string) => {
    Alert.alert('Delete Exam', 'This will also delete all questions and submissions.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await supabase.from('exams').delete().eq('id', id); load(); }},
    ]);
  };

  if (loading) return <ParticleBackground><LoadingState label="Loading exams..." /></ParticleBackground>;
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
              <Text style={styles.pageTitle}>Exam Management</Text>
              <Text style={styles.pageSubtitle}>Create and manage exams</Text>
            </View>
            <NeonButton title="Create" onPress={() => { setEditing(null); setShowForm(true); }} variant="primary" icon={<Plus color="#fff" size={16} />} style={{ height: 40, paddingHorizontal: 14 }} />
          </View>
        </FadeIn>

        {exams.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <FileText color={Colors.neutral[600]} size={32} />
            <Text style={styles.emptyText}>No exams yet. Create one for your students.</Text>
          </GlassCard>
        ) : (
          <View style={{ gap: Spacing.sm }}>
            {exams.map((exam, idx) => (
              <FadeIn key={exam.id} delay={idx * 30}>
                <GlassCard style={styles.examCard} padding={Spacing.md}>
                  <View style={styles.examHeader}>
                    <View style={styles.examIcon}><FileText color={Colors.primary[400]} size={18} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.examCourse}>{exam.course?.code}</Text>
                      <Text style={styles.examTitle}>{exam.title}</Text>
                    </View>
                    <View style={styles.actionCol}>
                      <TouchableOpacity onPress={() => setShowQuestions(exam)} style={styles.actionBtn}><Edit3 color={Colors.secondary[400]} size={16} /></TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDelete(exam.id)} style={styles.actionBtn}><Trash2 color={Colors.error[400]} size={16} /></TouchableOpacity>
                    </View>
                  </View>
                  {exam.description && <Text style={styles.examDesc}>{exam.description}</Text>}
                  <View style={styles.examMeta}>
                    <View style={styles.metaItem}><Clock color={Colors.neutral[600]} size={12} /><Text style={styles.metaText}>{exam.duration_minutes} min</Text></View>
                    <View style={styles.metaItem}><CheckCircle2 color={Colors.neutral[600]} size={12} /><Text style={styles.metaText}>{exam.total_marks} marks</Text></View>
                    {exam.due_date && <Badge label={new Date(exam.due_date).toLocaleDateString()} color="warning" size="sm" />}
                  </View>
                  <NeonButton title="Manage Questions" onPress={() => setShowQuestions(exam)} variant="ghost" style={{ marginTop: Spacing.sm, height: 40 }} />
                </GlassCard>
              </FadeIn>
            ))}
          </View>
        )}
      </ScrollView>

      <ExamFormModal visible={showForm} onClose={() => setShowForm(false)} exam={editing} courses={courses} profileId={profile?.id || ''} onSave={load} />
      <QuestionsModal exam={showQuestions} onClose={() => setShowQuestions(null)} />
    </ParticleBackground>
  );
}

function ExamFormModal({ visible, onClose, exam, courses, profileId, onSave }: { visible: boolean; onClose: () => void; exam: Exam | null; courses: Course[]; profileId: string; onSave: () => void }) {
  const [title, setTitle] = useState(exam?.title || '');
  const [description, setDescription] = useState(exam?.description || '');
  const [courseId, setCourseId] = useState(exam?.course_id || '');
  const [duration, setDuration] = useState(exam?.duration_minutes?.toString() || '60');
  const [totalMarks, setTotalMarks] = useState(exam?.total_marks?.toString() || '100');
  const [dueDate, setDueDate] = useState(exam?.due_date ? exam.due_date.slice(0, 16) : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setTitle(exam?.title || '');
    setDescription(exam?.description || '');
    setCourseId(exam?.course_id || '');
    setDuration(exam?.duration_minutes?.toString() || '60');
    setTotalMarks(exam?.total_marks?.toString() || '100');
    setDueDate(exam?.due_date ? exam.due_date.slice(0, 16) : '');
  }, [exam]);

  const handleSave = async () => {
    if (!title || !courseId) { setError('Title and course are required'); return; }
    setSaving(true);
    setError('');
    const data = {
      course_id: courseId,
      title,
      description: description || null,
      duration_minutes: parseInt(duration) || 60,
      total_marks: parseInt(totalMarks) || 100,
      due_date: dueDate ? new Date(dueDate).toISOString() : null,
      created_by: profileId,
    };
    if (exam) {
      await supabase.from('exams').update(data).eq('id', exam.id);
    } else {
      await supabase.from('exams').insert(data);
    }
    setSaving(false);
    onClose();
    onSave();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{exam ? 'Edit Exam' : 'Create Exam'}</Text>
          <TouchableOpacity onPress={onClose}><X color={Colors.neutral[800]} size={24} /></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 100 }}>
          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
          <Input label="Exam Title" value={title} onChangeText={setTitle} placeholder="e.g. Midterm Exam" />
          <Input label="Description" value={description} onChangeText={setDescription} placeholder="Exam description" />
          <Text style={styles.inputLabel}>Course</Text>
          <View style={styles.pickerBox}>
            <ScrollView nestedScrollEnabled style={{ maxHeight: 150 }}>
              {courses.map(c => (
                <TouchableOpacity key={c.id} onPress={() => setCourseId(c.id)} style={[styles.pickerItem, courseId === c.id && styles.pickerItemActive]}>
                  <Text style={[styles.pickerText, courseId === c.id && styles.pickerTextActive]}>{c.code} - {c.title}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
          <Input label="Duration (minutes)" value={duration} onChangeText={setDuration} placeholder="60" keyboardType="numeric" />
          <Input label="Total Marks" value={totalMarks} onChangeText={setTotalMarks} placeholder="100" keyboardType="numeric" />
          <Input label="Due Date (YYYY-MM-DDTHH:MM)" value={dueDate} onChangeText={setDueDate} placeholder="2026-07-30T14:00" />
        </ScrollView>
        <View style={styles.modalFooter}>
          <NeonButton title={exam ? 'Update' : 'Create Exam'} onPress={handleSave} loading={saving} />
        </View>
      </View>
    </Modal>
  );
}

function QuestionsModal({ exam, onClose }: { exam: Exam | null; onClose: () => void }) {
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [qText, setQText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correct, setCorrect] = useState('');
  const [saving, setSaving] = useState(false);

  const loadQuestions = useCallback(async () => {
    if (!exam) return;
    const { data } = await supabase.from('exam_questions').select('*').eq('exam_id', exam.id);
    if (data) setQuestions(data as ExamQuestion[]);
  }, [exam]);

  useEffect(() => { if (exam) loadQuestions(); }, [exam, loadQuestions]);

  const addQuestion = async () => {
    if (!qText || !correct) return;
    setSaving(true);
    await supabase.from('exam_questions').insert({
      exam_id: exam!.id,
      question_text: qText,
      option_a: optA || null,
      option_b: optB || null,
      option_c: optC || null,
      option_d: optD || null,
      correct_answer: correct,
    });
    setSaving(false);
    setQText(''); setOptA(''); setOptB(''); setOptC(''); setOptD(''); setCorrect('');
    setShowAdd(false);
    loadQuestions();
  };

  const deleteQuestion = async (id: string) => {
    await supabase.from('exam_questions').delete().eq('id', id);
    loadQuestions();
  };

  if (!exam) return null;

  return (
    <Modal visible={!!exam} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <View>
            <Text style={styles.modalTitle}>{exam.title}</Text>
            <Text style={styles.modalSubtitle}>{questions.length} questions</Text>
          </View>
          <TouchableOpacity onPress={onClose}><X color={Colors.neutral[800]} size={24} /></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 100 }}>
          {questions.map((q, i) => (
            <GlassCard key={q.id} style={styles.questionCard} padding={Spacing.md}>
              <View style={styles.questionHeader}>
                <Text style={styles.questionNum}>Q{i + 1}</Text>
                <TouchableOpacity onPress={() => deleteQuestion(q.id)}><Trash2 color={Colors.error[400]} size={14} /></TouchableOpacity>
              </View>
              <Text style={styles.questionText}>{q.question_text}</Text>
              {q.option_a && <Text style={styles.optionText}>A. {q.option_a}</Text>}
              {q.option_b && <Text style={styles.optionText}>B. {q.option_b}</Text>}
              {q.option_c && <Text style={styles.optionText}>C. {q.option_c}</Text>}
              {q.option_d && <Text style={styles.optionText}>D. {q.option_d}</Text>}
              <Text style={styles.correctAnswer}>Correct: {q.correct_answer}</Text>
            </GlassCard>
          ))}

          {showAdd ? (
            <GlassCard style={styles.addForm} padding={Spacing.md}>
              <Input label="Question" value={qText} onChangeText={setQText} placeholder="Question text" />
              <Input label="Option A" value={optA} onChangeText={setOptA} placeholder="Option A" />
              <Input label="Option B" value={optB} onChangeText={setOptB} placeholder="Option B" />
              <Input label="Option C" value={optC} onChangeText={setOptC} placeholder="Option C" />
              <Input label="Option D" value={optD} onChangeText={setOptD} placeholder="Option D" />
              <Input label="Correct Answer" value={correct} onChangeText={setCorrect} placeholder="Type the exact correct option text" />
              <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md }}>
                <NeonButton title="Cancel" onPress={() => setShowAdd(false)} variant="ghost" style={{ flex: 1 }} />
                <NeonButton title="Add" onPress={addQuestion} loading={saving} style={{ flex: 1 }} />
              </View>
            </GlassCard>
          ) : (
            <NeonButton title="Add Question" onPress={() => setShowAdd(true)} variant="secondary" icon={<Plus color="#fff" size={16} />} style={{ marginTop: Spacing.md }} />
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, paddingTop: Spacing.xl, gap: Spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  pageTitle: { color: Colors.neutral[950], fontSize: FontSizes.xxl, fontWeight: '800' },
  pageSubtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 4 },
  emptyCard: { alignItems: 'center', padding: Spacing.xxl, gap: Spacing.md },
  emptyText: { color: Colors.neutral[700], fontSize: FontSizes.sm, textAlign: 'center' },
  examCard: { gap: Spacing.xs },
  examHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  examIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  examCourse: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  examTitle: { color: Colors.neutral[950], fontSize: FontSizes.md, fontWeight: '600', marginTop: 2 },
  examDesc: { color: Colors.neutral[700], fontSize: FontSizes.sm, lineHeight: 18 },
  examMeta: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center', flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: Colors.neutral[600], fontSize: FontSizes.xs },
  actionCol: { gap: 6 },
  actionBtn: { padding: 6, borderRadius: Radius.sm, backgroundColor: Colors.neutral[100] },
  modalContainer: { flex: 1, backgroundColor: Colors.neutral[50] },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg, paddingTop: Spacing.xxl, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  modalTitle: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '700' },
  modalSubtitle: { color: Colors.neutral[600], fontSize: FontSizes.sm, marginTop: 2 },
  errorBox: { backgroundColor: Colors.error[500] + '15', borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md },
  errorText: { color: Colors.error[400], fontSize: FontSizes.sm },
  inputLabel: { color: Colors.neutral[800], fontSize: FontSizes.sm, fontWeight: '600', marginBottom: 6, marginTop: Spacing.sm },
  pickerBox: { backgroundColor: Colors.neutral[100], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.glass.border },
  pickerItem: { paddingVertical: 10, paddingHorizontal: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  pickerItemActive: { backgroundColor: Colors.primary[400] + '20' },
  pickerText: { color: Colors.neutral[800], fontSize: FontSizes.sm },
  pickerTextActive: { color: Colors.primary[400], fontWeight: '600' },
  modalFooter: { padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.glass.border },
  questionCard: { marginBottom: Spacing.md },
  questionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xs },
  questionNum: { color: Colors.primary[400], fontSize: FontSizes.sm, fontWeight: '700' },
  questionText: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600', marginBottom: Spacing.xs },
  optionText: { color: Colors.neutral[700], fontSize: FontSizes.xs, marginTop: 2 },
  correctAnswer: { color: Colors.success[400], fontSize: FontSizes.xs, fontWeight: '600', marginTop: Spacing.xs },
  addForm: { marginTop: Spacing.md },
});
