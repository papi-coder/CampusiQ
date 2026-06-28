import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle, TouchableOpacity, ActivityIndicator, Platform, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radius, FontSizes, Spacing, Shadows } from './theme';

// ============ GLASS CARD ============
export function GlassCard({ children, style, gradient, padding = Spacing.lg }: {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  gradient?: boolean;
  padding?: number;
}) {
  return (
    <View style={[styles.glassCard, { padding }, style]}>
      {gradient && (
        <LinearGradient
          colors={[Colors.primary[500] + '15', Colors.secondary[500] + '10']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      {children}
    </View>
  );
}

// ============ NEON BUTTON ============
export function NeonButton({ title, onPress, variant = 'primary', loading, disabled, style, icon }: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  icon?: React.ReactNode;
}) {
  const colors = {
    primary: [Colors.primary[400], Colors.primary[600]],
    secondary: [Colors.secondary[400], Colors.secondary[600]],
    danger: [Colors.error[400], Colors.error[600]],
    ghost: ['transparent', 'transparent'],
  };
  const isGhost = variant === 'ghost';

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={[styles.neonButton, isGhost && styles.neonButtonGhost, disabled && styles.disabled, style]}
    >
      {!isGhost && (
        <LinearGradient
          colors={colors[variant] as [string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      {loading ? (
        <ActivityIndicator color={isGhost ? Colors.primary[400] : '#fff'} size="small" />
      ) : (
        <View style={styles.buttonContent}>
          {icon}
          <Text style={[styles.buttonText, isGhost && styles.buttonTextGhost]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ============ SECTION HEADER ============
export function SectionHeader({ title, subtitle, action }: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
      </View>
      {action}
    </View>
  );
}

// ============ BADGE ============
export function Badge({ label, color = 'primary', size = 'md' }: {
  label: string;
  color?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'error' | 'neutral';
  size?: 'sm' | 'md';
}) {
  const colorMap: Record<string, string> = {
    primary: Colors.primary[400],
    secondary: Colors.secondary[400],
    accent: Colors.accent[400],
    success: Colors.success[400],
    warning: Colors.warning[400],
    error: Colors.error[400],
    neutral: Colors.neutral[600],
  };
  return (
    <View style={[styles.badge, { backgroundColor: colorMap[color] + '20', borderColor: colorMap[color] + '60' }, size === 'sm' && styles.badgeSm]}>
      <Text style={[styles.badgeText, { color: colorMap[color] }, size === 'sm' && styles.badgeTextSm]}>{label}</Text>
    </View>
  );
}

// ============ STAT CARD ============
export function StatCard({ label, value, icon, color = 'primary' }: {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  color?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning';
}) {
  const colorMap: Record<string, string> = {
    primary: Colors.primary[400],
    secondary: Colors.secondary[400],
    accent: Colors.accent[400],
    success: Colors.success[400],
    warning: Colors.warning[400],
  };
  return (
    <GlassCard style={styles.statCard} padding={Spacing.md}>
      <View style={[styles.statIcon, { backgroundColor: colorMap[color] + '20' }]}>{icon}</View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </GlassCard>
  );
}

// ============ EMPTY STATE ============
export function EmptyState({ icon, title, subtitle }: {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.emptyState}>
      {icon && <View style={styles.emptyIcon}>{icon}</View>}
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle && <Text style={styles.emptySubtitle}>{subtitle}</Text>}
    </View>
  );
}

// ============ LOADING ============
export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <View style={styles.loadingState}>
      <ActivityIndicator size="large" color={Colors.primary[400]} />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  );
}

// ============ ERROR STATE ============
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.errorState}>
      <Text style={styles.errorText}>{message}</Text>
      {onRetry && <NeonButton title="Retry" onPress={onRetry} variant="ghost" style={{ marginTop: Spacing.md }} />}
    </View>
  );
}

// ============ ANIMATED FADE IN ============
export function FadeIn({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: ViewStyle }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 500, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 500, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[{ opacity, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
}

// ============ INPUT ============
export function Input({ label, value, onChangeText, placeholder, secure, error, autoCapitalize, keyboardType }: {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  secure?: boolean;
  error?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words';
  keyboardType?: 'default' | 'email-address' | 'numeric';
}) {
  return (
    <View style={styles.inputContainer}>
      {label && <Text style={styles.inputLabel}>{label}</Text>}
      <View style={[styles.inputBox, error && styles.inputBoxError]}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.neutral[600]}
          secureTextEntry={secure}
          autoCapitalize={autoCapitalize ?? 'none'}
          keyboardType={keyboardType ?? 'default'}
        />
      </View>
      {error && <Text style={styles.inputError}>{error}</Text>}
    </View>
  );
}

// Need to import TextInput separately
import { TextInput } from 'react-native';

const styles = StyleSheet.create({
  glassCard: {
    backgroundColor: Colors.glass.background,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.glass.border,
    overflow: 'hidden',
  },
  neonButton: {
    height: 52,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  neonButtonGhost: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.primary[400] + '60',
  },
  disabled: { opacity: 0.5 },
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { color: '#fff', fontSize: FontSizes.md, fontWeight: '700', letterSpacing: 0.5 },
  buttonTextGhost: { color: Colors.primary[400] },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  sectionTitle: { color: Colors.neutral[950], fontSize: FontSizes.lg, fontWeight: '700' },
  sectionSubtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill, borderWidth: 1, alignSelf: 'flex-start' },
  badgeSm: { paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { fontSize: FontSizes.xs, fontWeight: '600' },
  badgeTextSm: { fontSize: 10 },
  statCard: { flex: 1, alignItems: 'flex-start', minWidth: 100 },
  statIcon: { width: 36, height: 36, borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.sm },
  statValue: { color: Colors.neutral[950], fontSize: FontSizes.xl, fontWeight: '700' },
  statLabel: { color: Colors.neutral[700], fontSize: FontSizes.xs, marginTop: 2 },
  emptyState: { alignItems: 'center', paddingVertical: Spacing.xxl },
  emptyIcon: { marginBottom: Spacing.md },
  emptyTitle: { color: Colors.neutral[800], fontSize: FontSizes.lg, fontWeight: '600', textAlign: 'center' },
  emptySubtitle: { color: Colors.neutral[600], fontSize: FontSizes.sm, marginTop: Spacing.xs, textAlign: 'center' },
  loadingState: { alignItems: 'center', paddingVertical: Spacing.xxl, gap: Spacing.md },
  loadingText: { color: Colors.neutral[700], fontSize: FontSizes.sm },
  errorState: { alignItems: 'center', paddingVertical: Spacing.xxl },
  errorText: { color: Colors.error[400], fontSize: FontSizes.sm, textAlign: 'center' },
  inputContainer: { marginBottom: Spacing.md },
  inputLabel: { color: Colors.neutral[800], fontSize: FontSizes.sm, fontWeight: '600', marginBottom: 6 },
  inputBox: { backgroundColor: Colors.neutral[100], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.glass.border, paddingHorizontal: Spacing.md },
  inputBoxError: { borderColor: Colors.error[400] },
  input: { color: Colors.neutral[950], fontSize: FontSizes.md, height: 48 },
  inputError: { color: Colors.error[400], fontSize: FontSizes.xs, marginTop: 4 },
});
