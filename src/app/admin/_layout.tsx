import { Platform, Pressable, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Stack, useRouter } from 'expo-router';

import { Icon } from '@/components/Icon';
import { Colors } from '@/constants/theme';

export default function AdminLayout() {
  const router = useRouter();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="orders/[id]"
        options={{
          headerShown: true,
          title: 'Detalle de pedido',
          headerTintColor: Colors.text,
          headerTransparent: true,
          headerBackground: () => (
            <BlurView
              intensity={68}
              tint="light"
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor:
                    Platform.OS === 'web' ? 'rgba(255,255,255,0.78)' : 'rgba(255,255,255,0.5)',
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,0.85)',
                },
              ]}
            />
          ),
          headerTitleStyle: {
            fontWeight: '800',
            fontSize: 17,
          },
          headerLeft: () => (
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              style={{ paddingHorizontal: 12 }}
              accessibilityRole="button"
              accessibilityLabel="Volver"
            >
              <Icon name="back" size={22} color={Colors.text} />
            </Pressable>
          ),
        }}
      />
    </Stack>
  );
}
