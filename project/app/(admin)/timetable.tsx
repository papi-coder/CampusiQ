import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn, Input } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { Calendar, Plus, X, Edit3, Trash2, Clock, MapPin } from 'lucide-react-native';
import type { TimetableSlot, Course, Lecturer } from '@/lib/supabase';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function AdminTimetableScreen() {
  const [slots, setSlots] = useState<(TimetableSlot & { course?: Course })[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [lecturers, setLecturers] = useState<Lecturer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<TimetableSlot | null>(null);

  const load = useCallback(async () => {
    try {
      setError('');
      const [slotRes, courseRes, lectRes] = await Promise.all([
        supabase.from('timetable_slots').select('*, course:courses(*)').order('day_of_week'),
        supabase.from('courses').select('*').order('code'),
        supabase.from('lecturers').select('*').order('name'),
      ]);
      if (slotRes.data) setSlots(slotRes.data as any);
      if (courseRes.data) setCourses(courseRes.data as Course[]);
      if (lectRes.data) setLecturers(lectRes.data as Lecturer[]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id: string) => {
    Alert.alert('Delete Slot', 'Remove this timetable entry?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await supabase.from('timetable_slots').delete().eq('id', id); load(); }},
    ]);
  };

  if (loading) return <ParticleBackground><LoadingState label="Loading timetable..." /></ParticleBackground>;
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
              <Text style={styles.pageTitle}>Timetable Management</Text>
              <Text style={styles.pageSubtitle}>{slots.length} class slots</Text>
            </View>
            <NeonButton title="Add" onPress={() => { setEditing(null); setShowForm(true); }} variant="primary" icon={<Plus color="#fff" size={16} />} style={{ height: 40, paddingHorizontal: 14 }} />
          </View>
        </FadeIn>

        {slots.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <Calendar color={Colors.neutral[600]} size={32} />
            <Text style={styles.emptyText}>No timetable slots yet. Add class schedules.</Text>
          </GlassCard>
        ) : (
          <View style={{ gap: Spacing.sm }}>
            {slots.map((slot, idx) => (
              <FadeIn key={slot.id} delay={idx * 30}>
                <GlassCard style={styles.slotRow} padding={Spacing.md}>
                  <View style={styles.slotIcon}><Calendar color={Colors.primary[400]} size={16} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.slotCourse}>{slot.course?.code || 'Unknown'}</Text>
                    <Text style={styles.slotTitle} numberOfLines={1}>{slot.course?.title}</Text>
                    <View style={styles.slotMeta}>
                      <View style={styles.metaItem}><Clock color={Colors.neutral[600]} size={10} /><Text style={styles.metaText}>{DAYS[slot.day_of_week]} {slot.start_time}-{slot.end_time}</Text></View>
                      {slot.venue && <View style={styles.metaItem}><MapPin color={Colors.neutral[600]} size={10} /><Text style={styles.metaText}>{slot.venue}</Text></View>}
                    </View>
                  </View>
                  <View style={styles.actionCol}>
                    <TouchableOpacity onPress={() => { setEditing(slot); setShowForm(true); }} style={styles.actionBtn}><Edit3 color={Colors.secondary[400]} size={16} /></TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDelete(slot.id)} style={styles.actionBtn}><Trash2 color={Colors.error[400]} size={16} /></TouchableOpacity>
                  </View>
                </GlassCard>
              </FadeIn>
            ))}
          </View>
        )}
      </ScrollView>

      <SlotFormModal visible={showForm} onClose={() => setShowForm(false)} slot={editing} courses={courses} lecturers={lecturers} onSave={load} />
    </ParticleBackground>
  );
}

function SlotFormModal({ visible, onClose, slot, courses, lecturers, onSave }: { visible: boolean; onClose: () => void; slot: TimetableSlot | null; courses: Course[]; lecturers: Lecturer[]; onSave: () => void }) {
  const [courseId, setCourseId] = useState(slot?.course_id || '');
  const [lecturerId, setLecturerId] = useState(slot?.lecturer_id || '');
  const [day, setDay] = useState(slot?.day_of_week?.toString() || '1');
  const [startTime, setStartTime] = useState(slot?.start_time || '08:00');
  const [endTime, setEndTime] = useState(slot?.end_time || '10:00');
  const [venue, setVenue] = useState(slot?.venue || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setCourseId(slot?.course_id || '');
    setLecturerId(slot?.lecturer_id || '');
    setDay(slot?.day_of_week?.toString() || '1');
    setStartTime(slot?.start_time || '08:00');
    setEndTime(slot?.end_time || '10:00');
    setVenue(slot?.venue || '');
  }, [slot]);

  const handleSave = async () => {
    if (!courseId) { setError('Course is required'); return; }
    setSaving(true);
    setError('');
    const data = {
      course_id: courseId,
      lecturer_id: lecturerId || null,
      day_of_week: parseInt(day),
      start_time: startTime,
      end_time: endTime,
      venue: venue || null,
    };
    if (slot) {
      await supabase.from('timetable_slots').update(data).eq('id', slot.id);
    } else {
      await supabase.from('timetable_slots').insert(data);
    }
    setSaving(false);
    onClose();
    onSave();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{slot ? 'Edit Slot' : 'Add Slot'}</Text>
          <TouchableOpacity onPress={onClose}><X color={Colors.neutral[800]} size={24} /></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 100 }}>
          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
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
          <Text style={styles.inputLabel}>Lecturer (optional)</Text>
          <View style={styles.pickerBox}>
            <ScrollView nestedScrollEnabled style={{ maxHeight: 120 }}>
              <TouchableOpacity onPress={() => setLecturerId('')} style={[styles.pickerItem, !lecturerId && styles.pickerItemActive]}>
                <Text style={[styles.pickerText, !lecturerId && styles.pickerTextActive]}>None</Text>
              </TouchableOpacity>
              {lecturers.map(l => (
                <TouchableOpacity key={l.id} onPress={() => setLecturerId(l.id)} style={[styles.pickerItem, lecturerId === l.id && styles.pickerItemActive]}>
                  <Text style={[styles.pickerText, lecturerId === l.id && styles.pickerTextActive]}>{l.title} {l.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
          <Text style={styles.inputLabel}>Day</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, marginBottom: Spacing.md }}>
            {DAYS.map((d, i) => (
              <TouchableOpacity key={d} onPress={() => setDay(i.toString())} style={[styles.dayChip, day === i.toString() && styles.dayChipActive]}>
                <Text style={[styles.dayText, day === i.toString() && styles.dayTextActive]}>{d.slice(0, 3)}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Input label="Start time (HH:MM)" value={startTime} onChangeText={setStartTime} placeholder="08:00" />
          <Input label="End time (HH:MM)" value={endTime} onChangeText={setEndTime} placeholder="10:00" />
          <Input label="Venue" value={venue} onChangeText={setVenue} placeholder="e.g. Block A, Room 101" />
        </ScrollView>
        <View style={styles.modalFooter}>
          <NeonButton title={slot ? 'Update' : 'Add Slot'} onPress={handleSave} loading={saving} />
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
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  slotIcon: { width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  slotCourse: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  slotTitle: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600', marginTop: 2 },
  slotMeta: { flexDirection: 'row', gap: Spacing.md, marginTop: 4, flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: Colors.neutral[600], fontSize: 10 },
  actionCol: { gap: 8 },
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
  dayChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.md, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border },
  dayChipActive: { backgroundColor: Colors.primary[400], borderColor: Colors.primary[400] },
  dayText: { color: Colors.neutral[700], fontSize: FontSizes.xs, fontWeight: '600' },
  dayTextActive: { color: '#fff' },
  modalFooter: { padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.glass.border },
});
