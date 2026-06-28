import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Colors, FontSizes, Spacing, Radius } from '@/lib/theme';
import { NeonButton, Input } from '@/lib/components';
import { ParticleBackground } from '@/lib/particle-bg';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles } from 'lucide-react-native';
import type { Faculty, Programme } from '@/lib/supabase';

export default function SignUpScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [studentId, setStudentId] = useState('');
  const [programmeId, setProgrammeId] = useState('');
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.from('faculties').select('*').then(({ data }) => {
      if (data) setFaculties(data as Faculty[]);
    });
    supabase.from('programmes').select('*').then(({ data }) => {
      if (data) setProgrammes(data as Programme[]);
    });
  }, []);

  const handleSignUp = async () => {
    if (!fullName || !email || !password) { setError('Please fill in all fields'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
    setLoading(true);
    setError('');
    const { error } = await signUp(email, password, fullName, role, studentId || undefined, programmeId || undefined);
    setLoading(false);
    if (error) setError(error);
  };

  return (
    <ParticleBackground>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.logoContainer}>
            <LinearGradient colors={[Colors.primary[400], Colors.secondary[400]]} style={styles.logoCircle}>
              <Sparkles color="#fff" size={28} />
            </LinearGradient>
            <Text style={styles.appName}>CampusIQ</Text>
          </View>

          <View style={styles.formContainer}>
            <Text style={styles.title}>Create your account</Text>
            <Text style={styles.subtitle}>Join the intelligent campus ecosystem</Text>

            {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}

            <Input label="Full Name" value={fullName} onChangeText={setFullName} placeholder="Kwame Mensah" autoCapitalize="words" />
            <Input label="Email" value={email} onChangeText={setEmail} placeholder="you@kstu.edu.gh" keyboardType="email-address" />
            <Input label="Password" value={password} onChangeText={setPassword} placeholder="At least 6 characters" secure />

            <Text style={styles.inputLabel}>I am a...</Text>
            <View style={styles.roleRow}>
              {(['student', 'lecturer', 'admin'] as const).map((r) => (
                <TouchableOpacity
                  key={r}
                  onPress={() => setRole(r)}
                  style={[styles.roleChip, role === r && styles.roleChipActive]}
                >
                  <Text style={[styles.roleChipText, role === r && styles.roleChipTextActive]}>
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {role === 'student' && (
              <>
                <Input label="Student ID" value={studentId} onChangeText={setStudentId} placeholder="e.g. 3121XXXX" />
                <Text style={styles.inputLabel}>Programme</Text>
                <View style={styles.pickerBox}>
                  <ScrollView nestedScrollEnabled style={{ maxHeight: 120 }}>
                    {programmes.map((p) => (
                      <TouchableOpacity
                        key={p.id}
                        onPress={() => setProgrammeId(p.id)}
                        style={[styles.pickerItem, programmeId === p.id && styles.pickerItemActive]}
                      >
                        <Text style={[styles.pickerItemText, programmeId === p.id && styles.pickerItemTextActive]}>
                          {p.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </>
            )}

            <NeonButton title="Create Account" onPress={handleSignUp} loading={loading} style={{ marginTop: Spacing.lg }} />
            <NeonButton title="Back to Sign In" onPress={() => router.push('/(auth)/sign-in')} variant="ghost" style={{ marginTop: Spacing.sm }} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ParticleBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: Spacing.xl, paddingTop: Spacing.xxl },
  logoContainer: { alignItems: 'center', marginBottom: Spacing.xl },
  logoCircle: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center' },
  appName: { color: Colors.neutral[950], fontSize: FontSizes.xl, fontWeight: '800', marginTop: Spacing.sm },
  formContainer: { backgroundColor: Colors.glass.background, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.glass.border, padding: Spacing.xl },
  title: { color: Colors.neutral[950], fontSize: FontSizes.xl, fontWeight: '700', textAlign: 'center' },
  subtitle: { color: Colors.neutral[700], fontSize: FontSizes.sm, textAlign: 'center', marginTop: 4, marginBottom: Spacing.lg },
  errorBox: { backgroundColor: Colors.error[500] + '15', borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.error[400] + '40' },
  errorText: { color: Colors.error[400], fontSize: FontSizes.sm, textAlign: 'center' },
  inputLabel: { color: Colors.neutral[800], fontSize: FontSizes.sm, fontWeight: '600', marginBottom: 6, marginTop: Spacing.sm },
  roleRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  roleChip: { flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: Radius.md, backgroundColor: Colors.neutral[100], borderWidth: 1, borderColor: Colors.glass.border, alignItems: 'center' },
  roleChipActive: { backgroundColor: Colors.primary[400] + '20', borderColor: Colors.primary[400] },
  roleChipText: { color: Colors.neutral[700], fontSize: FontSizes.sm, fontWeight: '600' },
  roleChipTextActive: { color: Colors.primary[400] },
  pickerBox: { backgroundColor: Colors.neutral[100], borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.glass.border, maxHeight: 120 },
  pickerItem: { paddingVertical: 10, paddingHorizontal: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.glass.border },
  pickerItemActive: { backgroundColor: Colors.primary[400] + '20' },
  pickerItemText: { color: Colors.neutral[800], fontSize: FontSizes.sm },
  pickerItemTextActive: { color: Colors.primary[400], fontWeight: '600' },
});
