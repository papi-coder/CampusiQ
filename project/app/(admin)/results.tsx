import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn, Input } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { GraduationCap, Plus, X, Edit3, Award } from 'lucide-react-native';
import type { Result, Profile, Course } from '@/lib/supabase';

export default function AdminResultsScreen() {
  const [results, setResults] = useState<(Result & { course?: Course })[]>([]);
  const [students, setStudents] = useState<Profile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Result | null>(null);

  const load = useCallback(async () => {
    try {
      setError('');
      const [resRes, studRes, courseRes] = await Promise.all([
        supabase.from('results').select('*, course:courses(*)').order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').eq('role', 'student').order('full_name'),
        supabase.from('courses').select('*').order('code'),
      ]);
      if (resRes.data) setResults(resRes.data as any);
      if (studRes.data) setStudents(studRes.data as Profile[]);
      if (courseRes.data) setCourses(courseRes.data as Course[]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <ParticleBackground><LoadingState label="Loading results..." /></ParticleBackground>;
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
              <Text style={styles.pageTitle}>Results & Grading</Text>
              <Text style={styles.pageSubtitle}>{results.length} results recorded</Text>
            </View>
            <NeonButton title="Add" onPress={() => { setEditing(null); setShowForm(true); }} variant="primary" icon={<Plus color="#fff" size={16} />} style={{ height: 40, paddingHorizontal: 14 }} />
          </View>
        </FadeIn>

        {results.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <GraduationCap color={Colors.neutral[600]} size={32} />
            <Text style={styles.emptyText}>No results yet. Add student grades.</Text>
          </GlassCard>
        ) : (
          <View style={{ gap: Spacing.sm }}>
            {results.map((result, idx) => (
              <FadeIn key={result.id} delay={idx * 30}>
                <GlassCard style={styles.resultRow} padding={Spacing.md}>
                  <View style={styles.resultIcon}><Award color={Colors.primary[400]} size={16} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resultCourse}>{result.course?.code || 'Unknown'}</Text>
                    <Text style={styles.resultTitle} numberOfLines={1}>{result.course?.title}</Text>
                    <View style={styles.resultMeta}>
                      <Text style={styles.metaText}>CA: {result.ca_score} | Exam: {result.exam_score}</Text>
                    </View>
                  </View>
                  <View style={styles.scoreBox}>
                    <Text style={styles.scoreTotal}>{result.total_score.toFixed(0)}</Text>
                    {result.grade && <Badge label={result.grade} color={result.grade.startsWith('A') ? 'success' : result.grade.startsWith('F') ? 'error' : 'warning'} size="sm" />}
                  </View>
                  <TouchableOpacity onPress={() => { setEditing(result); setShowForm(true); }} style={styles.actionBtn}>
                    <Edit3 color={Colors.secondary[400]} size={16} />
                  </TouchableOpacity>
                </GlassCard>
              </FadeIn>
            ))}
          </View>
        )}
      </ScrollView>

      <ResultFormModal visible={showForm} onClose={() => setShowForm(false)} result={editing} students={students} courses={courses} onSave={load} />
    </ParticleBackground>
  );
}

function ResultFormModal({ visible, onClose, result, students, courses, onSave }: { visible: boolean; onClose: () => void; result: Result | null; students: Profile[]; courses: Course[]; onSave: () => void }) {
  const [studentId, setStudentId] = useState(result?.student_id || '');
  const [courseId, setCourseId] = useState(result?.course_id || '');
  const [caScore, setCaScore] = useState(result?.ca_score?.toString() || '');
  const [examScore, setExamScore] = useState(result?.exam_score?.toString() || '');
  const [grade, setGrade] = useState(result?.grade || '');
  const [semester, setSemester] = useState(result?.semester || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setStudentId(result?.student_id || '');
    setCourseId(result?.course_id || '');
    setCaScore(result?.ca_score?.toString() || '');
    setExamScore(result?.exam_score?.toString() || '');
    setGrade(result?.grade || '');
    setSemester(result?.semester || '');
  }, [result]);

  const handleSave = async () => {
    if (!studentId || !courseId) { setError('Student and course are required'); return; }
    setSaving(true);
    setError('');
    const data = {
      student_id: studentId,
      course_id: courseId,
      ca_score: caScore ? parseFloat(caScore) : 0,
      exam_score: examScore ? parseFloat(examScore) : 0,
      grade: grade || null,
      semester: semester || null,
    };
    if (result) {
      await supabase.from('results').update(data).eq('id', result.id);
    } else {
      await supabase.from('results').insert(data);
    }
    setSaving(false);
    onClose();
    onSave();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{result ? 'Edit Result' : 'Add Result'}</Text>
          <TouchableOpacity onPress={onClose}><X color={Colors.neutral[800]} size={24} /></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 100 }}>
          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
          <Text style={styles.inputLabel}>Student</Text>
          <View style={styles.pickerBox}>
            <ScrollView nestedScrollEnabled style={{ maxHeight: 150 }}>
              {students.map(s => (
                <TouchableOpacity key={s.id} onPress={() => setStudentId(s.id)} style={[styles.pickerItem, studentId === s.id && styles.pickerItemActive]}>
                  <Text style={[styles.pickerText, studentId === s.id && styles.pickerTextActive]}>{s.full_name} ({s.student_id || 'No ID'})</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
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
          <Input label="CA Score (0-40)" value={caScore} onChangeText={setCaScore} placeholder="30" keyboardType="numeric" />
          <Input label="Exam Score (0-60)" value={examScore} onChangeText={setExamScore} placeholder="45" keyboardType="numeric" />
          <Text style={styles.inputLabel}>Grade</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, marginBottom: Spacing.md }}>
            {['A', 'B+', 'B', 'C+', 'C', 'D', 'F'].map(g => (
              <TouchableOpacity key={g} onPress={() => setGrade(g)} style={[styles.gradeChip, grade === g && styles.gradeChipActive]}>
                <Text style={[styles.gradeText, grade === g && styles.gradeTextActive]}>{g}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Input label="Semester" value={semester} onChangeText={setSemester} placeholder="e.g. 2025/2026 Sem 1" />
        </ScrollView>
        <View style={styles.modalFooter}>
          <NeonButton title={result ? 'Update' : 'Add Result'} onPress={handleSave} loading={saving} />
        </View>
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
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  resultIcon: { width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  resultCourse: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  resultTitle: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600', marginTop: 2 },
  resultMeta: { marginTop: 4 },
  metaText: { color: Colors.neutral[600], fontSize: 10 },
  scoreBox: { alignItems: 'center', gap: 4 },
  scoreTotal: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '800' },
  actionBtn: { padding: 6, borderRadius: Radius.sm, backgroundColor: Colors.neutral[100] },
  modalContainer: { flex: 1, backgroundColor: Colors.neutral[50] },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg, paddingTop: Spacing.xxl, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  modalTitle: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '700' },
  errorBox: { backgroundColor: Colors.error[500] + '15', borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md },
  errorText: { color: Colors.error[400], fontSize: FontSizes.sm },
  inputLabel: { color: Colors.neutral[800], fontSize: FontSizes.sm, fontWeight: '600', marginBottom: 6, marginTop: Spacing.sm },
  pickerBox: { backgroundColor: Colors.neutral[100], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.glass.border },
  pickerItem: { paddingVertical: 10, paddingHorizontal: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  pickerItemActive: { backgroundColor: Colors.primary[400] + '20' },
  pickerText: { color: Colors.neutral[800], fontSize: FontSizes.sm },
  pickerTextActive: { color: Colors.primary[400], fontWeight: '600' },
  gradeChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: Radius.md, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border },
  gradeChipActive: { backgroundColor: Colors.primary[400], borderColor: Colors.primary[400] },
  gradeText: { color: Colors.neutral[700], fontSize: FontSizes.sm, fontWeight: '700' },
  gradeTextActive: { color: '#fff' },
  modalFooter: { padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.glass.border },
});
