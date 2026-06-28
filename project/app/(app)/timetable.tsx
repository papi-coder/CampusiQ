import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, FadeIn, Badge } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { MapPin } from 'lucide-react-native';
import type { TimetableSlot, Enrollment } from '@/lib/supabase';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TimetableScreen() {
  const { profile } = useAuth();
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDay, setSelectedDay] = useState(new Date().getDay());

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      setError('');
      // Get enrolled course IDs
      const enrollRes = await supabase.from('enrollments').select('course_id').eq('student_id', profile.id).eq('status', 'enrolled');
      const courseIds = enrollRes.data?.map((e: any) => e.course_id) || [];

      if (courseIds.length === 0) {
        setSlots([]);
        return;
      }

      const slotRes = await supabase.from('timetable_slots').select('*, course:courses(*)').in('course_id', courseIds).order('start_time');
      if (slotRes.data) setSlots(slotRes.data as TimetableSlot[]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => { load(); }, [load]);

  const daySlots = slots.filter(s => s.day_of_week === selectedDay).sort((a, b) => a.start_time.localeCompare(b.start_time));

  if (loading) return <ParticleBackground><LoadingState label="Loading timetable..." /></ParticleBackground>;
  if (error) return <ParticleBackground><ErrorState message={error} onRetry={load} /></ParticleBackground>;

  return (
    <ParticleBackground>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.primary[400]} />}
      >
        <FadeIn>
          <Text style={styles.pageTitle}>Smart Schedule</Text>
          <Text style={styles.pageSubtitle}>Your weekly class timetable</Text>
        </FadeIn>

        {/* Day selector */}
        <FadeIn delay={100}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, marginBottom: Spacing.lg }}>
            {DAYS.map((day, i) => (
              <TouchableOpacity
                key={day}
                onPress={() => setSelectedDay(i)}
                style={[styles.dayChip, selectedDay === i && styles.dayChipActive]}
              >
                <Text style={[styles.dayText, selectedDay === i && styles.dayTextActive]}>{day}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </FadeIn>

        <FadeIn delay={200}>
          <SectionHeader title={DAY_FULL[selectedDay]} subtitle={`${daySlots.length} classes scheduled`} />
        </FadeIn>

        {daySlots.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <Text style={styles.emptyText}>No classes scheduled for this day.</Text>
            <Text style={styles.emptySubtext}>Enjoy your free time or use it to study!</Text>
          </GlassCard>
        ) : (
          <View style={{ gap: Spacing.sm }}>
            {daySlots.map((slot, idx) => (
              <FadeIn key={slot.id} delay={idx * 50}>
                <GlassCard style={styles.slotCard} padding={Spacing.md}>
                  <View style={styles.timeColumn}>
                    <Text style={styles.timeText}>{slot.start_time}</Text>
                    <Text style={styles.timeSubtext}>{slot.end_time}</Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.courseCode}>{slot.course?.code}</Text>
                    <Text style={styles.courseTitle} numberOfLines={2}>{slot.course?.title}</Text>
                    {slot.venue && (
                      <View style={styles.venueRow}>
                        <MapPin color={Colors.secondary[400]} size={12} />
                        <Text style={styles.venueText}>{slot.venue}</Text>
                      </View>
                    )}
                  </View>
                  <Badge label={slot.course?.credits ? `${slot.course.credits}cr` : ''} color="primary" size="sm" />
                </GlassCard>
              </FadeIn>
            ))}
          </View>
        )}
      </ScrollView>
    </ParticleBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, paddingTop: Spacing.xl },
  pageTitle: { color: Colors.neutral[950], fontSize: FontSizes.xxl, fontWeight: '800' },
  pageSubtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 4 },
  dayChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: Radius.md, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border },
  dayChipActive: { backgroundColor: Colors.primary[400], borderColor: Colors.primary[400] },
  dayText: { color: Colors.neutral[700], fontSize: FontSizes.sm, fontWeight: '600' },
  dayTextActive: { color: '#fff' },
  emptyCard: { alignItems: 'center', padding: Spacing.xxl },
  emptyText: { color: Colors.neutral[800], fontSize: FontSizes.md, fontWeight: '600', textAlign: 'center' },
  emptySubtext: { color: Colors.neutral[600], fontSize: FontSizes.sm, marginTop: 4, textAlign: 'center' },
  slotCard: { flexDirection: 'row', alignItems: 'center' },
  timeColumn: { width: 60 },
  timeText: { color: Colors.primary[400], fontSize: FontSizes.sm, fontWeight: '700' },
  timeSubtext: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2 },
  divider: { width: 1, height: 40, backgroundColor: Colors.glass.border, marginHorizontal: Spacing.md },
  courseCode: { color: Colors.secondary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  courseTitle: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600', marginTop: 2 },
  venueRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  venueText: { color: Colors.neutral[700], fontSize: FontSizes.xs },
});
