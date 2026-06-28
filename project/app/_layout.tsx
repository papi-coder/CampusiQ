import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthProvider, useAuth } from '@/lib/auth';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Colors } from '@/lib/theme';

function RootLayoutNav() {
  const { session, profile, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inAppGroup = segments[0] === '(app)';
    const inAdminGroup = segments[0] === '(admin)';
    const inLecturerGroup = segments[0] === '(lecturer)';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/sign-in');
    } else if (session && inAuthGroup) {
      if (profile?.role === 'admin' || profile?.role === 'hod') {
        router.replace('/(admin)');
      } else if (profile?.role === 'lecturer') {
        router.replace('/(lecturer)');
      } else {
        router.replace('/(app)');
      }
    } else if (session && profile && !inAuthGroup) {
      // Redirect if wrong group for role
      if ((profile.role === 'admin' || profile.role === 'hod') && !inAdminGroup) {
        router.replace('/(admin)');
      } else if (profile.role === 'lecturer' && !inLecturerGroup) {
        router.replace('/(lecturer)');
      } else if (profile.role === 'student' && !inAppGroup) {
        router.replace('/(app)');
      }
    }
  }, [session, profile, loading, segments]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.primary[400]} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(app)" />
      <Stack.Screen name="(admin)" />
      <Stack.Screen name="(lecturer)" />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

export default function RootLayout() {
  useFrameworkReady();

  return (
    <AuthProvider>
      <RootLayoutNav />
      <StatusBar style="light" />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.neutral[50],
  },
});
