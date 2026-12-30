import { LinearGradient } from 'expo-linear-gradient';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { Colors, Radii, Spacing } from '@/constants/theme';
import { AppProvider, useApp } from '@/features/auth/AppContext';

function RootNavigator() {
  const { currentUser, isHydrating } = useApp();
  const isAdminGroup =
    currentUser?.role === 'admin' || currentUser?.apiRole === 'superadmin';
  const isEmployeeGroup = currentUser?.role === 'employee';

  if (isHydrating) {
    return (
      <AmbientBackground>
        <View style={styles.splashWrap}>
          <GlassSurface
            variant="elevated"
            borderRadius={Radii.xl}
            contentStyle={styles.splashCard}
          >
            <LinearGradient
              colors={Colors.brandGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.splashLogo}
            >
              <Icon name="chair" size={24} color="#0A0A0A" />
            </LinearGradient>
            <Text style={styles.splashTitle}>SillitasApp</Text>
            <Text style={styles.splashSub}>Preparando tu espacio de trabajo...</Text>
            <ActivityIndicator size="small" color={Colors.lilac} style={{ marginTop: 4 }} />
          </GlassSurface>
        </View>
      </AmbientBackground>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.background } }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!currentUser}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={isAdminGroup}>
        <Stack.Screen name="admin" />
      </Stack.Protected>
      <Stack.Protected guard={isEmployeeGroup}>
        <Stack.Screen name="employee" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: Colors.background }}>
      <AppProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splashWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  splashCard: {
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.xl + 4,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  splashLogo: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  splashTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  splashSub: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
});
