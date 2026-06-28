import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { NeonButton, Input } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles } from 'lucide-react-native';

export default function SignInScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    if (!email || !password) { setError('Please fill in all fields'); return; }
    setLoading(true);
    setError('');
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) setError(error);
  };

  return (
    <ParticleBackground>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.logoContainer}>
            <LinearGradient colors={[Colors.primary[400], Colors.secondary[400]]} style={styles.logoCircle}>
              <Sparkles color="#fff" size={32} />
            </LinearGradient>
            <Text style={styles.appName}>CampusIQ</Text>
            <Text style={styles.appSubtitle}>Kumasi Technical University</Text>
          </View>

          <View style={styles.formContainer}>
            <Text style={styles.title}>Welcome back, Scholar</Text>
            <Text style={styles.subtitle}>Sign in to your intelligent campus</Text>

            {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}

            <Input label="Email" value={email} onChangeText={setEmail} placeholder="you@kstu.edu.gh" keyboardType="email-address" />
            <Input label="Password" value={password} onChangeText={setPassword} placeholder="••••••••" secure />

            <NeonButton title="Sign In" onPress={handleSignIn} loading={loading} style={{ marginTop: Spacing.md }} />

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>New to CampusIQ?</Text>
              <View style={styles.dividerLine} />
            </View>

            <NeonButton title="Create Account" onPress={() => router.push('/(auth)/sign-up')} variant="ghost" />

            <Text style={styles.hint}>Admin? Use your admin credentials to access the admin panel.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ParticleBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'center', padding: Spacing.xl },
  logoContainer: { alignItems: 'center', marginBottom: Spacing.xxl },
  logoCircle: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center' },
  appName: { color: Colors.neutral[950], fontSize: FontSizes.xxl, fontWeight: '800', marginTop: Spacing.md, letterSpacing: 1 },
  appSubtitle: { color: Colors.secondary[400], fontSize: FontSizes.sm, marginTop: 4, letterSpacing: 0.5 },
  formContainer: { backgroundColor: Colors.glass.background, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.glass.border, padding: Spacing.xl, },
  title: { color: Colors.neutral[950], fontSize: FontSizes.xl, fontWeight: '700', textAlign: 'center' },
  subtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm, textAlign: 'center', marginTop: 4, marginBottom: Spacing.xl },
  errorBox: { backgroundColor: Colors.error[500] + '15', borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.error[400] + '40' },
  errorText: { color: Colors.error[400], fontSize: FontSizes.sm, textAlign: 'center' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: Spacing.lg },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.glass.border },
  dividerText: { color: Colors.neutral[600], fontSize: FontSizes.xs, marginHorizontal: Spacing.md },
  hint: { color: Colors.neutral[600], fontSize: FontSizes.xs, textAlign: 'center', marginTop: Spacing.lg },
});
