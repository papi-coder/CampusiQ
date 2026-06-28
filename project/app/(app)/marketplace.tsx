import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Modal, TextInput, Linking } from 'react-native';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, NeonButton, FadeIn, Input } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { Store, Tag, Plus, X, Phone, Flame } from 'lucide-react-native';
import type { MarketplaceListing } from '@/lib/supabase';

const CATEGORIES = ['All', 'Books', 'Electronics', 'Furniture', 'Clothing', 'Services', 'Other'];

export default function MarketplaceScreen() {
  const { profile } = useAuth();
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');
  const [showSell, setShowSell] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const { data, error } = await supabase.from('marketplace_listings').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      if (data) setListings(data as MarketplaceListing[]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = filter === 'All' ? listings : listings.filter(l => l.category === filter);

  if (loading) return <ParticleBackground><LoadingState label="Loading marketplace..." /></ParticleBackground>;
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
              <Text style={styles.pageTitle}>Campus Market</Text>
              <Text style={styles.pageSubtitle}>Buy and sell with fellow KsTU students</Text>
            </View>
            <NeonButton title="Sell" onPress={() => setShowSell(true)} variant="primary" icon={<Plus color="#fff" size={18} />} style={{ height: 40, paddingHorizontal: 16 }} />
          </View>
        </FadeIn>

        <FadeIn delay={100}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, marginBottom: Spacing.lg }}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity key={cat} onPress={() => setFilter(cat)} style={[styles.catChip, filter === cat && styles.catChipActive]}>
                <Text style={[styles.catText, filter === cat && styles.catTextActive]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </FadeIn>

        {filtered.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <Store color={Colors.neutral[600]} size={32} />
            <Text style={styles.emptyText}>No listings yet. Be the first to sell!</Text>
          </GlassCard>
        ) : (
          <View style={styles.grid}>
            {filtered.map((item, idx) => {
              const isHot = idx < 2;
              return (
                <FadeIn key={item.id} delay={idx * 50}>
                  <GlassCard style={styles.productCard} padding={Spacing.sm}>
                    {isHot && (
                      <View style={styles.hotBadge}>
                        <Flame color="#fff" size={10} />
                        <Text style={styles.hotText}>HOT</Text>
                      </View>
                    )}
                    <View style={styles.productImage}>
                      <Tag color={Colors.primary[400]} size={28} />
                    </View>
                    <Text style={styles.productTitle} numberOfLines={2}>{item.title}</Text>
                    {item.description && <Text style={styles.productDesc} numberOfLines={2}>{item.description}</Text>}
                    <View style={styles.productFooter}>
                      <Text style={styles.productPrice}>GHS {item.price.toFixed(2)}</Text>
                      {item.category && <Badge label={item.category} color="secondary" size="sm" />}
                    </View>
                    {item.condition && <Text style={styles.productCondition}>Condition: {item.condition}</Text>}
                    {item.contact && (
                      <TouchableOpacity onPress={() => Linking.openURL(`tel:${item.contact}`)} style={styles.contactBtn}>
                        <Phone color={Colors.primary[400]} size={12} />
                        <Text style={styles.contactText}>Contact Seller</Text>
                      </TouchableOpacity>
                    )}
                  </GlassCard>
                </FadeIn>
              );
            })}
          </View>
        )}
      </ScrollView>

      <SellModal visible={showSell} onClose={() => setShowSell(false)} onSave={load} />
    </ParticleBackground>
  );
}

function SellModal({ visible, onClose, onSave }: { visible: boolean; onClose: () => void; onSave: () => void }) {
  const { profile } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Books');
  const [condition, setCondition] = useState('Good');
  const [contact, setContact] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!profile) return;
    if (!title || !price) { setError('Title and price are required'); return; }
    setSaving(true);
    setError('');
    const { error } = await supabase.from('marketplace_listings').insert({
      seller_id: profile.id,
      title,
      description: description || null,
      price: parseFloat(price),
      category,
      condition,
      contact: contact || null,
    });
    setSaving(false);
    if (error) { setError(error.message); return; }
    setTitle(''); setDescription(''); setPrice(''); setContact('');
    onClose();
    onSave();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>List an Item</Text>
          <TouchableOpacity onPress={onClose}><X color={Colors.neutral[800]} size={24} /></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: 100 }}>
          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
          <Input label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Engineering Textbook" />
          <Input label="Description" value={description} onChangeText={setDescription} placeholder="Describe your item..." />
          <Input label="Price (GHS)" value={price} onChangeText={setPrice} placeholder="50.00" keyboardType="numeric" />
          <Text style={styles.inputLabel}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, marginBottom: Spacing.md }}>
            {CATEGORIES.slice(1).map(cat => (
              <TouchableOpacity key={cat} onPress={() => setCategory(cat)} style={[styles.catChip, category === cat && styles.catChipActive]}>
                <Text style={[styles.catText, category === cat && styles.catTextActive]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Text style={styles.inputLabel}>Condition</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, marginBottom: Spacing.md }}>
            {['New', 'Like New', 'Good', 'Fair'].map(c => (
              <TouchableOpacity key={c} onPress={() => setCondition(c)} style={[styles.catChip, condition === c && styles.catChipActive]}>
                <Text style={[styles.catText, condition === c && styles.catTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Input label="Contact (phone)" value={contact} onChangeText={setContact} placeholder="0501234567" keyboardType="numeric" />
        </ScrollView>
        <View style={styles.modalFooter}>
          <NeonButton title="Post Listing" onPress={handleSave} loading={saving} />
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
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.pill, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border },
  catChipActive: { backgroundColor: Colors.primary[400], borderColor: Colors.primary[400] },
  catText: { color: Colors.neutral[700], fontSize: FontSizes.xs, fontWeight: '600' },
  catTextActive: { color: '#fff' },
  emptyCard: { alignItems: 'center', padding: Spacing.xxl, gap: Spacing.md },
  emptyText: { color: Colors.neutral[700], fontSize: FontSizes.sm, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, justifyContent: 'space-between' },
  productCard: { width: '48%', position: 'relative' },
  hotBadge: { position: 'absolute', top: 8, right: 8, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: Colors.error[400], paddingHorizontal: 6, paddingVertical: 2, borderRadius: Radius.pill, zIndex: 1 },
  hotText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  productImage: { height: 80, borderRadius: Radius.md, backgroundColor: Colors.neutral[100], justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.sm },
  productTitle: { color: Colors.neutral[950], fontSize: FontSizes.sm, fontWeight: '600' },
  productDesc: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2, lineHeight: 16 },
  productFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.xs },
  productPrice: { color: Colors.success[400], fontSize: FontSizes.md, fontWeight: '700' },
  productCondition: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 4 },
  contactBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: Spacing.sm, paddingVertical: 6, paddingHorizontal: 12, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', alignSelf: 'flex-start' },
  contactText: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '600' },
  modalContainer: { flex: 1, backgroundColor: Colors.neutral[50] },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg, paddingTop: Spacing.xxl, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  modalTitle: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '700' },
  inputLabel: { color: Colors.neutral[800], fontSize: FontSizes.sm, fontWeight: '600', marginBottom: 6, marginTop: Spacing.sm },
  errorBox: { backgroundColor: Colors.error[500] + '15', borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md },
  errorText: { color: Colors.error[400], fontSize: FontSizes.sm },
  modalFooter: { padding: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.glass.border },
});
