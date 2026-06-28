import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, FadeIn, Badge } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { ChevronRight, Building2 } from 'lucide-react-native';
import type { Faculty, Programme } from '@/lib/supabase';

export default function ProgrammesScreen() {
  const router = useRouter();
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const [facRes, progRes] = await Promise.all([
        supabase.from('faculties').select('*').order('name'),
        supabase.from('programmes').select('*').order('name'),
      ]);
      if (facRes.data) setFaculties(facRes.data as Faculty[]);
      if (progRes.data) setProgrammes(progRes.data as Programme[]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <ParticleBackground><LoadingState label="Loading programmes..." /></ParticleBackground>;
  if (error) return <ParticleBackground><ErrorState message={error} onRetry={load} /></ParticleBackground>;

  return (
    <ParticleBackground>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.primary[400]} />}
      >
        <FadeIn>
          <Text style={styles.pageTitle}>Programmes</Text>
          <Text style={styles.pageSubtitle}>Browse all KsTU faculties and programmes</Text>
        </FadeIn>

        {faculties.map((faculty, idx) => {
          const facultyProgrammes = programmes.filter(p => p.faculty_id === faculty.id);
          return (
            <FadeIn key={faculty.id} delay={idx * 50}>
              <View style={{ marginBottom: Spacing.lg }}>
                <SectionHeader title={faculty.name} subtitle={faculty.short_name || ''} />
                <View style={{ gap: Spacing.sm }}>
                  {facultyProgrammes.map((prog) => (
                    <TouchableOpacity key={prog.id} onPress={() => router.push(`/programmes/${prog.id}` as any)} activeOpacity={0.7}>
                      <GlassCard style={styles.programmeCard} padding={Spacing.md}>
                        <View style={styles.programmeIcon}>
                          <Building2 color={Colors.primary[400]} size={18} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.programmeName} numberOfLines={2}>{prog.name}</Text>
                          <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: 4 }}>
                            {prog.degree_type && <Badge label={prog.degree_type} color="secondary" size="sm" />}
                            {prog.duration && <Badge label={prog.duration} color="neutral" size="sm" />}
                          </View>
                        </View>
                        <ChevronRight color={Colors.neutral[600]} size={20} />
                      </GlassCard>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </FadeIn>
          );
        })}
      </ScrollView>
    </ParticleBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, paddingTop: Spacing.xl },
  pageTitle: { color: Colors.neutral[950], fontSize: FontSizes.xxl, fontWeight: '800' },
  pageSubtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 4, marginBottom: Spacing.lg },
  programmeCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  programmeIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  programmeName: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600', flexShrink: 1 },
});
