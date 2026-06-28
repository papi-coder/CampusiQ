import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, StatCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { LinearGradient } from 'expo-linear-gradient';
import { Users, Building2, BookOpen, Wallet, TrendingUp, LogOut, Shield, ChevronRight, GraduationCap } from 'lucide-react-native';

export default function AdminOverview() {
  const { profile, signOut } = useAuth();
  const [stats, setStats] = useState({ students: 0, lecturers: 0, courses: 0, programmes: 0, hostels: 0, jobs: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const [studRes, lectRes, courseRes, progRes, hostelRes, jobRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact' }).eq('role', 'student'),
        supabase.from('profiles').select('id', { count: 'exact' }).eq('role', 'lecturer'),
        supabase.from('courses').select('id', { count: 'exact' }),
        supabase.from('programmes').select('id', { count: 'exact' }),
        supabase.from('hostels').select('id', { count: 'exact' }),
        supabase.from('jobs').select('id', { count: 'exact' }),
      ]);
      setStats({
        students: studRes.count || 0,
        lecturers: lectRes.count || 0,
        courses: courseRes.count || 0,
        programmes: progRes.count || 0,
        hostels: hostelRes.count || 0,
        jobs: jobRes.count || 0,
      });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <ParticleBackground><LoadingState label="Loading admin dashboard..." /></ParticleBackground>;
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
              <Text style={styles.greeting}>Admin Panel</Text>
              <Text style={styles.name}>{profile?.full_name}</Text>
            </View>
            <LinearGradient colors={[Colors.primary[400], Colors.secondary[400]]} style={styles.avatar}>
              <Shield color="#fff" size={24} />
            </LinearGradient>
          </View>
        </FadeIn>

        <FadeIn delay={100}>
          <View style={styles.statsGrid}>
            <StatCard label="Students" value={stats.students} icon={<Users color={Colors.primary[400]} size={18} />} color="primary" />
            <StatCard label="Lecturers" value={stats.lecturers} icon={<Users color={Colors.secondary[400]} size={18} />} color="secondary" />
            <StatCard label="Courses" value={stats.courses} icon={<BookOpen color={Colors.success[400]} size={18} />} color="success" />
            <StatCard label="Programmes" value={stats.programmes} icon={<GraduationCap color={Colors.warning[400]} size={18} />} color="warning" />
          </View>
        </FadeIn>

        <FadeIn delay={200}>
          <View style={styles.statsGrid}>
            <StatCard label="Hostels" value={stats.hostels} icon={<Building2 color={Colors.primary[400]} size={18} />} color="primary" />
            <StatCard label="Jobs" value={stats.jobs} icon={<TrendingUp color={Colors.success[400]} size={18} />} color="success" />
          </View>
        </FadeIn>

        <FadeIn delay={300}>
          <SectionHeader title="Quick Actions" subtitle="Manage university data" />
          <View style={{ gap: Spacing.sm }}>
            <ActionRow icon={<Users color={Colors.primary[400]} size={18} />} title="Create Student/Lecturer Account" subtitle="Add new users" />
            <ActionRow icon={<Building2 color={Colors.secondary[400]} size={18} />} title="Manage Hostels" subtitle="Add, edit, or remove hostels" />
            <ActionRow icon={<Wallet color={Colors.success[400]} size={18} />} title="Manage Fees" subtitle="Set and track student fees" />
            <ActionRow icon={<BookOpen color={Colors.warning[400]} size={18} />} title="Manage Results" subtitle="Enter and edit student grades" />
          </View>
        </FadeIn>

        <NeonButton title="Sign Out" onPress={signOut} variant="danger" icon={<LogOut color="#fff" size={18} />} style={{ marginTop: Spacing.lg }} />
      </ScrollView>
    </ParticleBackground>
  );
}

function ActionRow({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <GlassCard style={styles.actionRow} padding={Spacing.md}>
      <View style={styles.actionIcon}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionSubtitle}>{subtitle}</Text>
      </View>
      <ChevronRight color={Colors.neutral[600]} size={18} />
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, paddingTop: Spacing.xl, gap: Spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { color: Colors.neutral[700], fontSize: FontSizes.md },
  name: { color: Colors.neutral[950], fontSize: FontSizes.xxl, fontWeight: '800' },
  avatar: { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center' },
  statsGrid: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  actionIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.neutral[100], justifyContent: 'center', alignItems: 'center' },
  actionTitle: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600' },
  actionSubtitle: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2 },
});
