import { Pressable } from 'react-native';
import { Stack, useRouter } from 'expo-router';

import { Icon } from '@/components/Icon';
import { Colors } from '@/constants/theme';

export default function EmployeeLayout() {
  const router = useRouter();

  const headerOptions = {
    headerShown: true,
    headerTintColor: Colors.text,
    headerShadowVisible: false,
    headerStyle: {
      backgroundColor: Colors.background,
    },
    headerTitleStyle: {
      fontWeight: '700' as const,
      fontSize: 16,
      color: Colors.text,
    },
    headerLeft: () => (
      <Pressable
        onPress={() => router.back()}
        hitSlop={12}
        style={({ pressed }) => [
          {
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: 'rgba(255, 255, 255, 0.09)',
            borderWidth: 1,
            borderColor: Colors.borderStrong,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 8,
          },
          pressed && { opacity: 0.72 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Volver"
      >
        <Icon name="back" size={18} color={Colors.text} />
      </Pressable>
    ),
  };

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="routes/[id]"
        options={{
          ...headerOptions,
          title: 'Detalle de servicio',
        }}
      />
      <Stack.Screen
        name="outbox"
        options={{
          ...headerOptions,
          title: 'Cola offline (Outbox)',
        }}
      />
    </Stack>
  );
}
