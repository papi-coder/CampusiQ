import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn, Input, StatCard } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { Wallet, Plus, X, Edit3, CreditCard } from 'lucide-react-native';
import type { Fee, Profile } from '@/lib/supabase';

export default function AdminFeesScreen() {
  const [fees, setFees] = useState<Fee[]>([]);
  const [students, setStudents] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Fee | null>(null);

  const load = useCallback(async () => {
    try {
      setError('');
      const [feesRes, studRes] = await Promise.all([
        supabase.from('fees').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').eq('role', 'student').order('full_name'),
      ]);
      if (feesRes.data) setFees(feesRes.data as Fee[]);
      if (studRes.data) setStudents(studRes.data as Profile[]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const totalAmount = fees.reduce((s, f) => s + f.amount, 0);
  const totalPaid = fees.reduce((s, f) => s + f.amount_paid, 0);
  const outstanding = totalAmount - totalPaid;

  if (loading) return <ParticleBackground><LoadingState label="Loading fees..." /></ParticleBackground>;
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
              <Text style={styles.pageTitle}>Fees & Finance</Text>
              <Text style={styles.pageSubtitle}>Manage student fees</Text>
            </View>
            <NeonButton title="Add" onPress={() => { setEditing(null); setShowForm(true); }} variant="primary" icon={<Plus color="#fff" size={16} />} style={{ height: 40, paddingHorizontal: 14 }} />
          </View>
        </FadeIn>

        <FadeIn delay={100}>
          <View style={styles.statsGrid}>
            <StatCard label="Total Billed" value={`GHS ${totalAmount.toFixed(0)}`} icon={<Wallet color={Colors.primary[400]} size={18} />} color="primary" />
            <StatCard label="Collected" value={`GHS ${totalPaid.toFixed(0)}`} icon={<CreditCard color={Colors.success[400]} size={18} />} color="success" />
            <StatCard label="Outstanding" value={`GHS ${outstanding.toFixed(0)}`} icon={<Wallet color={Colors.error[400]} size={18} />} color="warning" />
          </View>
        </FadeIn>

        {fees.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <Wallet color={Colors.neutral[600]} size={32} />
            <Text style={styles.emptyText}>No fee records yet.</Text>
          </GlassCard>
        ) : (
          <View style={{ gap: Spacing.sm }}>
            {fees.map((fee, idx) => {
              const student = students.find(s => s.id === fee.student_id);
              return (
                <FadeIn key={fee.id} delay={idx * 30}>
                  <GlassCard style={styles.feeRow} padding={Spacing.md}>
                    <View style={styles.feeIcon}><Wallet color={Colors.primary[400]} size={16} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.feeStudent}>{student?.full_name || 'Unknown'}</Text>
                      <Text style={styles.feeDesc}>{fee.description}</Text>
                      <View style={styles.feeMeta}>
                        <Text style={styles.feeAmount}>GHS {fee.amount.toFixed(2)}</Text>
                        <Text style={styles.feePaid}>Paid: GHS {fee.amount_paid.toFixed(2)}</Text>
                        {fee.due_date && <Text style={styles.feeDue}>Due: {new Date(fee.due_date).toLocaleDateString()}</Text>}
                      </View>
                    </View>
                    <View style={styles.feeRight}>
                      <Badge label={fee.status} color={fee.status === 'paid' ? 'success' : fee.status === 'partial' ? 'warning' : 'error'} size="sm" />
                      <TouchableOpacity onPress={() => { setEditing(fee); setShowForm(true); }} style={styles.actionBtn}>
                        <Edit3 color={Colors.secondary[400]} size={16} />
                      </TouchableOpacity>
                    </View>
                  </GlassCard>
                </FadeIn>
              );
            })}
          </View>
        )}
      </ScrollView>

      <FeeFormModal visible={showForm} onClose={() => setShowForm(false)} fee={editing} students={students} onSave={load} />
    </ParticleBackground>
  );
}

function FeeFormModal({ visible, onClose, fee, students, onSave }: { visible: boolean; onClose: () => void; fee: Fee | null; students: Profile[]; onSave: () => void }) {
  const [studentId, setStudentId] = useState(fee?.student_id || '');
  const [description, setDescription] = useState(fee?.description || '');
  const [amount, setAmount] = useState(fee?.amount?.toString() || '');
  const [amountPaid, setAmountPaid] = useState(fee?.amount_paid?.toString() || '');
  const [dueDate, setDueDate] = useState(fee?.due_date || '');
  const [status, setStatus] = useState<string>(fee?.status || 'unpaid');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setStudentId(fee?.student_id || '');
    setDescription(fee?.description || '');
    setAmount(fee?.amount?.toString() || '');
    setAmountPaid(fee?.amount_paid?.toString() || '');
    setDueDate(fee?.due_date || '');
    setStatus(fee?.status || 'unpaid');
  }, [fee]);

  const handleSave = async () => {
    if (!studentId || !description || !amount) { setError('Student, description, and amount are required'); return; }
    setSaving(true);
    setError('');
    const data = {
      student_id: studentId,
      description,
      amount: parseFloat(amount),
      amount_paid: amountPaid ? parseFloat(amountPaid) : 0,
      due_date: dueDate || null,
      status,
    };
    if (fee) {
      await supabase.from('fees').update(data).eq('id', fee.id);
    } else {
      await supabase.from('fees').insert(data);
    }
    setSaving(false);
    onClose();
    onSave();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{fee ? 'Edit Fee' : 'Add Fee'}</Text>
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
          <Input label="Description" value={description} onChangeText={setDescription} placeholder="e.g. Tuition 2025/2026 Sem 1" />
          <Input label="Amount (GHS)" value={amount} onChangeText={setAmount} placeholder="3000" keyboardType="numeric" />
          <Input label="Amount Paid (GHS)" value={amountPaid} onChangeText={setAmountPaid} placeholder="0" keyboardType="numeric" />
          <Input label="Due Date (YYYY-MM-DD)" value={dueDate} onChangeText={setDueDate} placeholder="2026-01-31" />
          <Text style={styles.inputLabel}>Status</Text>
          <View style={styles.statusRow}>
            {['unpaid', 'partial', 'paid', 'overdue'].map(s => (
              <TouchableOpacity key={s} onPress={() => setStatus(s)} style={[styles.statusChip, status === s && styles.statusChipActive]}>
                <Text style={[styles.statusText, status === s && styles.statusTextActive]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
        <View style={styles.modalFooter}>
          <NeonButton title={fee ? 'Update' : 'Add Fee'} onPress={handleSave} loading={saving} />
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
  statsGrid: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm },
  emptyCard: { alignItems: 'center', padding: Spacing.xxl, gap: Spacing.md },
  emptyText: { color: Colors.neutral[700], fontSize: FontSizes.sm, textAlign: 'center' },
  feeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  feeIcon: { width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  feeStudent: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '700' },
  feeDesc: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2 },
  feeMeta: { flexDirection: 'row', gap: Spacing.md, marginTop: 4, flexWrap: 'wrap' },
  feeAmount: { color: Colors.neutral[950], fontSize: FontSizes.xs, fontWeight: '600' },
  feePaid: { color: Colors.success[400], fontSize: FontSizes.xs },
  feeDue: { color: Colors.neutral[600], fontSize: FontSizes.xs },
  feeRight: { alignItems: 'flex-end', gap: 6 },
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
  statusRow: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap', marginBottom: Spacing.md },
  statusChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.md, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border },
  statusChipActive: { backgroundColor: Colors.primary[400], borderColor: Colors.primary[400] },
  statusText: { color: Colors.neutral[700], fontSize: FontSizes.xs, fontWeight: '600' },
  statusTextActive: { color: '#fff' },
  modalFooter: { padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.glass.border },
});
