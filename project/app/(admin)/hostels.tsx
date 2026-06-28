import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn, Input } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { Building2, Plus, X, Edit3, Trash2, Star } from 'lucide-react-native';
import type { Hostel } from '@/lib/supabase';

export default function AdminHostelsScreen() {
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [editing, setEditing] = useState<Hostel | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const { data, error } = await supabase.from('hostels').select('*').order('name');
      if (error) throw error;
      if (data) setHostels(data as Hostel[]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id: string) => {
    Alert.alert('Delete Hostel', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await supabase.from('hostels').delete().eq('id', id);
        load();
      }},
    ]);
  };

  if (loading) return <ParticleBackground><LoadingState label="Loading hostels..." /></ParticleBackground>;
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
              <Text style={styles.pageTitle}>Hostel Management</Text>
              <Text style={styles.pageSubtitle}>{hostels.length} hostels listed</Text>
            </View>
            <NeonButton title="Add" onPress={() => { setEditing(null); setShowForm(true); }} variant="primary" icon={<Plus color="#fff" size={16} />} style={{ height: 40, paddingHorizontal: 14 }} />
          </View>
        </FadeIn>

        <View style={{ gap: Spacing.sm }}>
          {hostels.map((hostel, idx) => (
            <FadeIn key={hostel.id} delay={idx * 30}>
              <GlassCard style={styles.hostelRow} padding={Spacing.md}>
                <View style={styles.hostelIcon}><Building2 color={Colors.primary[400]} size={18} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.hostelName}>{hostel.name}</Text>
                  <Text style={styles.hostelLocation}>{hostel.location}</Text>
                  <View style={styles.hostelMeta}>
                    {hostel.price_per_year != null && <Text style={styles.hostelPrice}>GHS {hostel.price_per_year}/yr</Text>}
                    {hostel.rating != null && <View style={styles.ratingRow}><Star color={Colors.accent[400]} size={10} fill={Colors.accent[400]} /><Text style={styles.ratingText}>{hostel.rating.toFixed(1)}</Text></View>}
                    {hostel.rooms_available != null && <Text style={styles.hostelRooms}>{hostel.rooms_available} rooms</Text>}
                  </View>
                </View>
                <View style={styles.actionCol}>
                  <TouchableOpacity onPress={() => { setEditing(hostel); setShowForm(true); }} style={styles.actionBtn}>
                    <Edit3 color={Colors.secondary[400]} size={16} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(hostel.id)} style={styles.actionBtn}>
                    <Trash2 color={Colors.error[400]} size={16} />
                  </TouchableOpacity>
                </View>
              </GlassCard>
            </FadeIn>
          ))}
        </View>
      </ScrollView>

      <HostelFormModal visible={showForm} onClose={() => setShowForm(false)} hostel={editing} onSave={load} />
    </ParticleBackground>
  );
}

function HostelFormModal({ visible, onClose, hostel, onSave }: { visible: boolean; onClose: () => void; hostel: Hostel | null; onSave: () => void }) {
  const [name, setName] = useState(hostel?.name || '');
  const [location, setLocation] = useState(hostel?.location || '');
  const [price, setPrice] = useState(hostel?.price_per_year?.toString() || '');
  const [rooms, setRooms] = useState(hostel?.rooms_available?.toString() || '');
  const [amenities, setAmenities] = useState(hostel?.amenities?.join(', ') || '');
  const [rating, setRating] = useState(hostel?.rating?.toString() || '');
  const [contact, setContact] = useState(hostel?.contact || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Reset when hostel changes
  useEffect(() => {
    setName(hostel?.name || '');
    setLocation(hostel?.location || '');
    setPrice(hostel?.price_per_year?.toString() || '');
    setRooms(hostel?.rooms_available?.toString() || '');
    setAmenities(hostel?.amenities?.join(', ') || '');
    setRating(hostel?.rating?.toString() || '');
    setContact(hostel?.contact || '');
  }, [hostel]);

  const handleSave = async () => {
    if (!name) { setError('Name is required'); return; }
    setSaving(true);
    setError('');
    const data = {
      name,
      location: location || null,
      price_per_year: price ? parseFloat(price) : null,
      rooms_available: rooms ? parseInt(rooms) : null,
      amenities: amenities ? amenities.split(',').map(a => a.trim()).filter(Boolean) : [],
      rating: rating ? parseFloat(rating) : 0,
      contact: contact || null,
    };
    if (hostel) {
      await supabase.from('hostels').update(data).eq('id', hostel.id);
    } else {
      await supabase.from('hostels').insert(data);
    }
    setSaving(false);
    onClose();
    onSave();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{hostel ? 'Edit Hostel' : 'Add Hostel'}</Text>
          <TouchableOpacity onPress={onClose}><X color={Colors.neutral[800]} size={24} /></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 100 }}>
          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
          <Input label="Name" value={name} onChangeText={setName} placeholder="Hostel name" />
          <Input label="Location" value={location} onChangeText={setLocation} placeholder="e.g. Bomso, Kumasi" />
          <Input label="Price per year (GHS)" value={price} onChangeText={setPrice} placeholder="2000" keyboardType="numeric" />
          <Input label="Rooms available" value={rooms} onChangeText={setRooms} placeholder="50" keyboardType="numeric" />
          <Input label="Amenities (comma-separated)" value={amenities} onChangeText={setAmenities} placeholder="WiFi, Water, Security" />
          <Input label="Rating (0-5)" value={rating} onChangeText={setRating} placeholder="4.5" keyboardType="numeric" />
          <Input label="Contact" value={contact} onChangeText={setContact} placeholder="0501234567" keyboardType="numeric" />
        </ScrollView>
        <View style={styles.modalFooter}>
          <NeonButton title={hostel ? 'Update' : 'Add Hostel'} onPress={handleSave} loading={saving} />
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
  hostelRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  hostelIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  hostelName: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '700' },
  hostelLocation: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2 },
  hostelMeta: { flexDirection: 'row', gap: Spacing.md, marginTop: 4 },
  hostelPrice: { color: Colors.success[400], fontSize: FontSizes.xs, fontWeight: '600' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  ratingText: { color: Colors.accent[400], fontSize: FontSizes.xs, fontWeight: '600' },
  hostelRooms: { color: Colors.neutral[600], fontSize: FontSizes.xs },
  actionCol: { gap: 8 },
  actionBtn: { padding: 6, borderRadius: Radius.sm, backgroundColor: Colors.neutral[100] },
  modalContainer: { flex: 1, backgroundColor: Colors.neutral[50] },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg, paddingTop: Spacing.xxl, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  modalTitle: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '700' },
  errorBox: { backgroundColor: Colors.error[500] + '15', borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md },
  errorText: { color: Colors.error[400], fontSize: FontSizes.sm },
  modalFooter: { padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.glass.border },
});
