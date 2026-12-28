import { Platform, Pressable, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Stack, useRouter } from 'expo-router';

import { Icon } from '@/components/Icon';
import { Colors } from '@/constants/theme';

export default function EmployeeLayout() {
  const router = useRouter();
  const renderBack = () => (
    <Pressable
      onPress={() => router.back()}
      hitSlop={12}
      style={{ paddingHorizontal: 12 }}
      accessibilityRole="button"
      accessibilityLabel="Volver"
    >
      <Icon name="back" size={22} color={Colors.text} />
    </Pressable>
  );

  const renderHeaderBg = () => (
    <BlurView
      intensity={72}
      tint="light"
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor:
            Platform.OS === 'web' ? 'rgba(255,255,255,0.82)' : 'rgba(255,255,255,0.55)',
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(255,255,255,0.85)',
        },
      ]}
    />
  );

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="routes/[id]"
        options={{
          headerShown: true,
          title: 'Detalle de servicio',
          headerTintColor: Colors.text,
          headerTransparent: true,
          headerBackground: renderHeaderBg,
          headerTitleStyle: { fontWeight: '800', fontSize: 17 },
          headerLeft: renderBack,
        }}
      />
      <Stack.Screen
        name="outbox"
        options={{
          headerShown: true,
          title: 'Cola offline (Outbox)',
          headerTintColor: Colors.text,
          headerTransparent: true,
          headerBackground: renderHeaderBg,
          headerTitleStyle: { fontWeight: '800', fontSize: 17 },
          headerLeft: renderBack,
        }}
      />
    </Stack>
  );
}
