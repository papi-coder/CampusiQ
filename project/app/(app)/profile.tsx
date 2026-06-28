import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn, StatCard } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { LinearGradient } from 'expo-linear-gradient';
import { GraduationCap, LogOut, Award, CreditCard, Bell, ChevronRight, User, BookOpen, Wallet } from 'lucide-react-native';
import type { Result, Fee, Enrollment, Notification } from '@/lib/supabase';

export default function ProfileScreen() {
  const router = useRouter();
  const { profile, signOut } = useAuth();
  const [results, setResults] = useState<Result[]>([]);
  const [fees, setFees] = useState<Fee[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      setError('');
      const [resRes, feesRes, enrollRes, notifRes] = await Promise.all([
        supabase.from('results').select('*, course:courses(*)').eq('student_id', profile.id),
        supabase.from('fees').select('*').eq('student_id', profile.id),
        supabase.from('enrollments').select('*, course:courses(*)').eq('student_id', profile.id),
        supabase.from('notifications').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(10),
      ]);
      if (resRes.data) setResults(resRes.data as Result[]);
      if (feesRes.data) setFees(feesRes.data as Fee[]);
      if (enrollRes.data) setEnrollments(enrollRes.data as Enrollment[]);
      if (notifRes.data) setNotifications(notifRes.data as Notification[]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => { load(); }, [load]);

  const totalFees = fees.reduce((s, f) => s + f.amount, 0);
  const paidFees = fees.reduce((s, f) => s + f.amount_paid, 0);
  const outstanding = totalFees - paidFees;
  const completedCourses = enrollments.filter(e => e.status === 'completed').length;
  const activeCourses = enrollments.filter(e => e.status === 'enrolled').length;

  if (loading) return <ParticleBackground><LoadingState label="Loading profile..." /></ParticleBackground>;
  if (error) return <ParticleBackground><ErrorState message={error} onRetry={load} /></ParticleBackground>;

  return (
    <ParticleBackground>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.primary[400]} />}
      >
        {/* Profile Header */}
        <FadeIn>
          <GlassCard style={styles.profileHeader} gradient>
            <LinearGradient colors={[Colors.primary[400], Colors.secondary[400]]} style={styles.avatar}>
              <GraduationCap color="#fff" size={28} />
            </LinearGradient>
            <Text style={styles.profileName}>{profile?.full_name}</Text>
            <Text style={styles.profileEmail}>{profile?.email}</Text>
            <View style={styles.profileMeta}>
              <Badge label={profile?.role?.toUpperCase() || 'STUDENT'} color="primary" />
              {profile?.student_id && <Badge label={profile.student_id} color="secondary" />}
              {profile?.level && <Badge label={`Level ${profile.level}`} color="accent" />}
            </View>
          </GlassCard>
        </FadeIn>

        {/* Stats */}
        <FadeIn delay={100}>
          <View style={styles.statsGrid}>
            <StatCard label="Active" value={activeCourses} icon={<BookOpen color={Colors.primary[400]} size={18} />} color="primary" />
            <StatCard label="Completed" value={completedCourses} icon={<Award color={Colors.success[400]} size={18} />} color="success" />
            <StatCard label="Results" value={results.length} icon={<GraduationCap color={Colors.secondary[400]} size={18} />} color="secondary" />
          </View>
        </FadeIn>

        {/* Fees Summary */}
        <FadeIn delay={200}>
          <SectionHeader title="Fees & Finance" subtitle="Your fee status" />
          <GlassCard style={styles.feesCard} padding={Spacing.md}>
            <View style={styles.feesRow}>
              <View style={styles.feesItem}>
                <Wallet color={Colors.neutral[600]} size={16} />
                <Text style={styles.feesLabel}>Total</Text>
                <Text style={styles.feesValue}>GHS {totalFees.toFixed(2)}</Text>
              </View>
              <View style={styles.feesItem}>
                <CreditCard color={Colors.success[400]} size={16} />
                <Text style={styles.feesLabel}>Paid</Text>
                <Text style={[styles.feesValue, { color: Colors.success[400] }]}>GHS {paidFees.toFixed(2)}</Text>
              </View>
              <View style={styles.feesItem}>
                <CreditCard color={outstanding > 0 ? Colors.error[400] : Colors.success[400]} size={16} />
                <Text style={styles.feesLabel}>Outstanding</Text>
                <Text style={[styles.feesValue, { color: outstanding > 0 ? Colors.error[400] : Colors.success[400] }]}>GHS {outstanding.toFixed(2)}</Text>
              </View>
            </View>
            {fees.length > 0 && (
              <View style={{ marginTop: Spacing.md, gap: Spacing.xs }}>
                {fees.map(fee => (
                  <View key={fee.id} style={styles.feeItem}>
                    <Text style={styles.feeDesc}>{fee.description}</Text>
                    <Badge label={fee.status} color={fee.status === 'paid' ? 'success' : fee.status === 'partial' ? 'warning' : 'error'} size="sm" />
                  </View>
                ))}
              </View>
            )}
          </GlassCard>
        </FadeIn>

        {/* Results */}
        {results.length > 0 && (
          <FadeIn delay={300}>
            <SectionHeader title="Academic Results" subtitle="Your grades" />
            <View style={{ gap: Spacing.sm }}>
              {results.map((result, i) => (
                <GlassCard key={result.id} style={styles.resultRow} padding={Spacing.md}>
                  <View style={styles.resultIcon}>
                    <Award color={Colors.primary[400]} size={16} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resultCode}>{result.course?.code}</Text>
                    <Text style={styles.resultTitle} numberOfLines={1}>{result.course?.title}</Text>
                  </View>
                  <View style={styles.resultScore}>
                    <Text style={styles.resultTotal}>{result.total_score.toFixed(0)}</Text>
                    <Text style={styles.resultGrade}>{result.grade || '-'}</Text>
                  </View>
                </GlassCard>
              ))}
            </View>
          </FadeIn>
        )}

        {/* Notifications */}
        {notifications.length > 0 && (
          <FadeIn delay={400}>
            <SectionHeader title="Notifications" subtitle="Recent updates" />
            <View style={{ gap: Spacing.sm }}>
              {notifications.map(n => (
                <GlassCard key={n.id} style={styles.notifRow} padding={Spacing.md}>
                  <Bell color={n.read ? Colors.neutral[600] : Colors.primary[400]} size={16} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.notifTitle}>{n.title}</Text>
                    {n.body && <Text style={styles.notifBody} numberOfLines={2}>{n.body}</Text>}
                  </View>
                  {!n.read && <View style={styles.unreadDot} />}
                </GlassCard>
              ))}
            </View>
          </FadeIn>
        )}

        {/* Sign Out */}
        <FadeIn delay={500}>
          <NeonButton title="Sign Out" onPress={signOut} variant="danger" icon={<LogOut color="#fff" size={18} />} style={{ marginTop: Spacing.lg }} />
        </FadeIn>
      </ScrollView>
    </ParticleBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, paddingTop: Spacing.xl, gap: Spacing.lg },
  profileHeader: { alignItems: 'center', padding: Spacing.xl },
  avatar: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center' },
  profileName: { color: Colors.neutral[950], fontSize: FontSizes.xl, fontWeight: '800', marginTop: Spacing.md },
  profileEmail: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 2 },
  profileMeta: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md, flexWrap: 'wrap', justifyContent: 'center' },
  statsGrid: { flexDirection: 'row', gap: Spacing.sm },
  feesCard: {},
  feesRow: { flexDirection: 'row', justifyContent: 'space-between' },
  feesItem: { alignItems: 'center', gap: 4 },
  feesLabel: { color: Colors.neutral[600], fontSize: FontSizes.xs },
  feesValue: { color: Colors.neutral[950], fontSize: FontSizes.md, fontWeight: '700' },
  feeItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  feeDesc: { color: Colors.neutral[800], fontSize: FontSizes.sm, flex: 1 },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  resultIcon: { width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  resultCode: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  resultTitle: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600', marginTop: 2 },
  resultScore: { alignItems: 'center' },
  resultTotal: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '800' },
  resultGrade: { color: Colors.secondary[400], fontSize: FontSizes.xs, fontWeight: '700' },
  notifRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  notifTitle: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600' },
  notifBody: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary[400] },
});
