import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn, Input } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { Users, UserPlus, X, Mail, Shield, Trash2, ChevronRight } from 'lucide-react-native';
import type { Profile, Programme } from '@/lib/supabase';

export default function AdminAccountsScreen() {
  const { profile } = useAuth();
  const [users, setUsers] = useState<Profile[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    try {
      setError('');
      const [usersRes, progRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('programmes').select('*').order('name'),
      ]);
      if (usersRes.data) setUsers(usersRes.data as Profile[]);
      if (progRes.data) setProgrammes(progRes.data as Programme[]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = filter === 'all' ? users : users.filter(u => u.role === filter);

  if (loading) return <ParticleBackground><LoadingState label="Loading accounts..." /></ParticleBackground>;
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
              <Text style={styles.pageTitle}>Account Management</Text>
              <Text style={styles.pageSubtitle}>Create and manage user accounts</Text>
            </View>
            <NeonButton title="Create" onPress={() => setShowCreate(true)} variant="primary" icon={<UserPlus color="#fff" size={16} />} style={{ height: 40, paddingHorizontal: 14 }} />
          </View>
        </FadeIn>

        <FadeIn delay={100}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, marginBottom: Spacing.lg }}>
            {['all', 'student', 'lecturer', 'admin', 'hod'].map(f => (
              <TouchableOpacity key={f} onPress={() => setFilter(f)} style={[styles.filterChip, filter === f && styles.filterChipActive]}>
                <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </FadeIn>

        <View style={{ gap: Spacing.sm }}>
          {filtered.map((user, idx) => (
            <FadeIn key={user.id} delay={idx * 30}>
              <GlassCard style={styles.userRow} padding={Spacing.md}>
                <View style={styles.userIcon}>
                  <Users color={Colors.primary[400]} size={18} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.userName}>{user.full_name}</Text>
                  <Text style={styles.userEmail}>{user.email}</Text>
                  {user.student_id && <Text style={styles.userMeta}>ID: {user.student_id}</Text>}
                </View>
                <Badge label={user.role} color={user.role === 'admin' ? 'error' : user.role === 'lecturer' ? 'secondary' : 'primary'} size="sm" />
              </GlassCard>
            </FadeIn>
          ))}
          {filtered.length === 0 && (
            <GlassCard style={styles.emptyCard}>
              <Text style={styles.emptyText}>No accounts found.</Text>
            </GlassCard>
          )}
        </View>
      </ScrollView>

      <CreateAccountModal visible={showCreate} onClose={() => setShowCreate(false)} programmes={programmes} onSave={load} />
    </ParticleBackground>
  );
}

function CreateAccountModal({ visible, onClose, programmes, onSave }: { visible: boolean; onClose: () => void; programmes: Programme[]; onSave: () => void }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [studentId, setStudentId] = useState('');
  const [programmeId, setProgrammeId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!fullName || !email || !password) { setError('All fields required'); return; }
    if (password.length < 6) { setError('Password must be 6+ characters'); return; }
    setSaving(true);
    setError('');

    // Create auth user via signUp
    const { data, error: signUpError } = await supabase.auth.signUp({ email, password });
    if (signUpError) { setError(signUpError.message); setSaving(false); return; }
    if (data.user) {
      const { error: profileError } = await supabase.from('profiles').insert({
        id: data.user.id,
        email,
        full_name: fullName,
        role,
        student_id: role === 'student' ? studentId : null,
        programme_id: role === 'student' ? (programmeId || null) : null,
      });
      if (profileError) { setError(profileError.message); setSaving(false); return; }
    }

    setSaving(false);
    setFullName(''); setEmail(''); setPassword(''); setStudentId(''); setProgrammeId('');
    onClose();
    onSave();
    Alert.alert('Success', 'Account created. The user can now sign in with these credentials.');
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Create Account</Text>
          <TouchableOpacity onPress={onClose}><X color={Colors.neutral[800]} size={24} /></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 100 }}>
          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
          <Input label="Full Name" value={fullName} onChangeText={setFullName} placeholder="Kwame Mensah" autoCapitalize="words" />
          <Input label="Email" value={email} onChangeText={setEmail} placeholder="user@kstu.edu.gh" keyboardType="email-address" />
          <Input label="Temporary Password" value={password} onChangeText={setPassword} placeholder="Min 6 characters" secure />

          <Text style={styles.inputLabel}>Role</Text>
          <View style={styles.roleRow}>
            {(['student', 'lecturer', 'admin', 'hod'] as const).map(r => (
              <TouchableOpacity key={r} onPress={() => setRole(r)} style={[styles.roleChip, role === r && styles.roleChipActive]}>
                <Text style={[styles.roleText, role === r && styles.roleTextActive]}>{r.charAt(0).toUpperCase() + r.slice(1)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {role === 'student' && (
            <>
              <Input label="Student ID" value={studentId} onChangeText={setStudentId} placeholder="e.g. 3121XXXX" />
              <Text style={styles.inputLabel}>Programme</Text>
              <View style={styles.pickerBox}>
                <ScrollView nestedScrollEnabled style={{ maxHeight: 150 }}>
                  {programmes.map(p => (
                    <TouchableOpacity key={p.id} onPress={() => setProgrammeId(p.id)} style={[styles.pickerItem, programmeId === p.id && styles.pickerItemActive]}>
                      <Text style={[styles.pickerText, programmeId === p.id && styles.pickerTextActive]}>{p.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </>
          )}
        </ScrollView>
        <View style={styles.modalFooter}>
          <NeonButton title="Create Account" onPress={handleCreate} loading={saving} />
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
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.pill, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border },
  filterChipActive: { backgroundColor: Colors.primary[400], borderColor: Colors.primary[400] },
  filterText: { color: Colors.neutral[700], fontSize: FontSizes.xs, fontWeight: '600' },
  filterTextActive: { color: '#fff' },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  userIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  userName: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600' },
  userEmail: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2 },
  userMeta: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2 },
  emptyCard: { alignItems: 'center', padding: Spacing.xl },
  emptyText: { color: Colors.neutral[700], fontSize: FontSizes.sm },
  modalContainer: { flex: 1, backgroundColor: Colors.neutral[50] },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg, paddingTop: Spacing.xxl, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  modalTitle: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '700' },
  errorBox: { backgroundColor: Colors.error[500] + '15', borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md },
  errorText: { color: Colors.error[400], fontSize: FontSizes.sm },
  inputLabel: { color: Colors.neutral[800], fontSize: FontSizes.sm, fontWeight: '600', marginBottom: 6, marginTop: Spacing.sm },
  roleRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md, flexWrap: 'wrap' },
  roleChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.md, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border },
  roleChipActive: { backgroundColor: Colors.primary[400] + '20', borderColor: Colors.primary[400] },
  roleText: { color: Colors.neutral[700], fontSize: FontSizes.xs, fontWeight: '600' },
  roleTextActive: { color: Colors.primary[400] },
  pickerBox: { backgroundColor: Colors.neutral[100], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.glass.border },
  pickerItem: { paddingVertical: 10, paddingHorizontal: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  pickerItemActive: { backgroundColor: Colors.primary[400] + '20' },
  pickerText: { color: Colors.neutral[800], fontSize: FontSizes.sm },
  pickerTextActive: { color: Colors.primary[400], fontWeight: '600' },
  modalFooter: { padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.glass.border },
});
