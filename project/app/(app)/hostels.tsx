import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Linking } from 'react-native';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { GlassCard, SectionHeader, LoadingState, ErrorState, Badge, FadeIn } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { MapPin, Star, Phone, Wifi, Droplet, Zap, Shield, Dumbbell, Utensils, Wind, Sparkles, Home } from 'lucide-react-native';
import type { Hostel } from '@/lib/supabase';

const AMENITY_ICONS: Record<string, React.ReactNode> = {
  WiFi: <Wifi size={12} color={Colors.secondary[400]} />,
  Water: <Droplet size={12} color={Colors.secondary[400]} />,
  Electricity: <Zap size={12} color={Colors.secondary[400]} />,
  Security: <Shield size={12} color={Colors.secondary[400]} />,
  Gym: <Dumbbell size={12} color={Colors.secondary[400]} />,
  Cafeteria: <Utensils size={12} color={Colors.secondary[400]} />,
  AC: <Wind size={12} color={Colors.secondary[400]} />,
  Laundry: <Sparkles size={12} color={Colors.secondary[400]} />,
  Cleaning: <Sparkles size={12} color={Colors.secondary[400]} />,
  Kitchen: <Home size={12} color={Colors.secondary[400]} />,
  Balcony: <Home size={12} color={Colors.secondary[400]} />,
  Parking: <Home size={12} color={Colors.secondary[400]} />,
  'Common Room': <Home size={12} color={Colors.secondary[400]} />,
  'Study Area': <Home size={12} color={Colors.secondary[400]} />,
};

export default function HostelsScreen() {
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [sortBy, setSortBy] = useState<'price' | 'rating'>('rating');

  const load = useCallback(async () => {
    try {
      setError('');
      const { data, error } = await supabase.from('hostels').select('*').order('rating', { ascending: false });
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

  const sorted = [...hostels].sort((a, b) => {
    if (sortBy === 'price') return (a.price_per_year || 0) - (b.price_per_year || 0);
    return (b.rating || 0) - (a.rating || 0);
  });

  if (loading) return <ParticleBackground><LoadingState label="Loading hostels..." /></ParticleBackground>;
  if (error) return <ParticleBackground><ErrorState message={error} onRetry={load} /></ParticleBackground>;

  return (
    <ParticleBackground>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={Colors.primary[400]} />}
      >
        <FadeIn>
          <Text style={styles.pageTitle}>Hostel Finder</Text>
          <Text style={styles.pageSubtitle}>Find accommodation near KsTU campus</Text>
        </FadeIn>

        {/* Campus Map placeholder */}
        <FadeIn delay={100}>
          <GlassCard style={styles.mapCard} padding={Spacing.md}>
            <View style={styles.mapHeader}>
              <MapPin color={Colors.primary[400]} size={20} />
              <Text style={styles.mapTitle}>Campus Map</Text>
              <Badge label="AR Available" color="accent" size="sm" />
            </View>
            <View style={styles.mapVisual}>
              {sorted.slice(0, 6).map((h, i) => {
                const positions = [{ top: '20%', left: '30%' }, { top: '50%', left: '60%' }, { top: '70%', left: '25%' }, { top: '30%', left: '70%' }, { top: '60%', left: '45%' }, { top: '15%', left: '55%' }];
                return (
                  <View key={h.id} style={[styles.mapPin, positions[i] || positions[0]] as any}>
                    <View style={styles.mapPinDot} />
                    <View style={styles.mapPinPulse} />
                  </View>
                );
              })}
              <View style={styles.mapCenter}>
                <Home color={Colors.primary[400]} size={20} />
                <Text style={styles.mapCenterText}>KsTU</Text>
              </View>
            </View>
          </GlassCard>
        </FadeIn>

        {/* Sort */}
        <FadeIn delay={200}>
          <View style={styles.sortRow}>
            <Text style={styles.sortLabel}>Sort by:</Text>
            <TouchableOpacity onPress={() => setSortBy('rating')} style={[styles.sortChip, sortBy === 'rating' && styles.sortChipActive]}>
              <Text style={[styles.sortText, sortBy === 'rating' && styles.sortTextActive]}>Rating</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setSortBy('price')} style={[styles.sortChip, sortBy === 'price' && styles.sortChipActive]}>
              <Text style={[styles.sortText, sortBy === 'price' && styles.sortTextActive]}>Price</Text>
            </TouchableOpacity>
          </View>
        </FadeIn>

        {/* Hostel cards */}
        <View style={{ gap: Spacing.md }}>
          {sorted.map((hostel, idx) => (
            <FadeIn key={hostel.id} delay={idx * 50}>
              <GlassCard style={styles.hostelCard} padding={Spacing.md}>
                <View style={styles.hostelHeader}>
                  <View style={styles.hostelIcon}>
                    <Home color={Colors.primary[400]} size={20} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.hostelName}>{hostel.name}</Text>
                    {hostel.location && (
                      <View style={styles.locationRow}>
                        <MapPin color={Colors.neutral[600]} size={12} />
                        <Text style={styles.hostelLocation}>{hostel.location}</Text>
                      </View>
                    )}
                  </View>
                  {hostel.rating && (
                    <View style={styles.ratingBox}>
                      <Star color={Colors.accent[400]} size={12} fill={Colors.accent[400]} />
                      <Text style={styles.ratingText}>{hostel.rating.toFixed(1)}</Text>
                    </View>
                  )}
                </View>

                {hostel.amenities && hostel.amenities.length > 0 && (
                  <View style={styles.amenitiesRow}>
                    {hostel.amenities.slice(0, 6).map((a, i) => (
                      <View key={i} style={styles.amenityChip}>
                        {AMENITY_ICONS[a] || <Home size={12} color={Colors.secondary[400]} />}
                        <Text style={styles.amenityText}>{a}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.hostelFooter}>
                  <View>
                    {hostel.price_per_year && <Text style={styles.priceText}>GHS {hostel.price_per_year.toFixed(0)}/year</Text>}
                    {hostel.rooms_available != null && <Text style={styles.roomsText}>{hostel.rooms_available} rooms available</Text>}
                  </View>
                  {hostel.contact && (
                    <TouchableOpacity onPress={() => Linking.openURL(`tel:${hostel.contact}`)} style={styles.contactBtn}>
                      <Phone color="#fff" size={14} />
                      <Text style={styles.contactBtnText}>Contact</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </GlassCard>
            </FadeIn>
          ))}
        </View>
      </ScrollView>
    </ParticleBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100, paddingTop: Spacing.xl, gap: Spacing.lg },
  pageTitle: { color: Colors.neutral[950], fontSize: FontSizes.xxl, fontWeight: '800' },
  pageSubtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 4 },
  mapCard: {},
  mapHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.md },
  mapTitle: { color: Colors.neutral[950], fontSize: FontSizes.md, fontWeight: '700', flex: 1 },
  mapVisual: { height: 160, backgroundColor: Colors.neutral[100], borderRadius: Radius.md, position: 'relative', overflow: 'hidden' },
  mapPin: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  mapPinDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary[400], zIndex: 2 },
  mapPinPulse: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.primary[400] + '30' },
  mapCenter: { position: 'absolute', top: '40%', left: '45%', alignItems: 'center' },
  mapCenterText: { color: Colors.primary[400], fontSize: FontSizes.xs, fontWeight: '700', marginTop: 2 },
  sortRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  sortLabel: { color: Colors.neutral[700], fontSize: FontSizes.sm },
  sortChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.pill, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border },
  sortChipActive: { backgroundColor: Colors.primary[400], borderColor: Colors.primary[400] },
  sortText: { color: Colors.neutral[700], fontSize: FontSizes.xs, fontWeight: '600' },
  sortTextActive: { color: '#fff' },
  hostelCard: { gap: Spacing.sm },
  hostelHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  hostelIcon: { width: 44, height: 44, borderRadius: Radius.md, backgroundColor: Colors.primary[400] + '20', justifyContent: 'center', alignItems: 'center' },
  hostelName: { color: Colors.neutral[950], fontSize: FontSizes.md, fontWeight: '700' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  hostelLocation: { color: Colors.neutral[600], fontSize: FontSizes.xs },
  ratingBox: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.accent[400] + '20', paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.pill },
  ratingText: { color: Colors.accent[400], fontSize: FontSizes.sm, fontWeight: '700' },
  amenitiesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  amenityChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.neutral[100], paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.pill },
  amenityText: { color: Colors.neutral[700], fontSize: 10 },
  hostelFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.xs },
  priceText: { color: Colors.success[400], fontSize: FontSizes.md, fontWeight: '700' },
  roomsText: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginTop: 2 },
  contactBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary[400], paddingHorizontal: 16, paddingVertical: 8, borderRadius: Radius.md },
  contactBtnText: { color: '#fff', fontSize: FontSizes.sm, fontWeight: '600' },
});
