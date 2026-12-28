import { Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';

import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { Colors, Radii, Shadow } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';

export default function AdminTabsLayout() {
  const { alerts } = useApp();
  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primaryDark,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: {
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: Platform.OS === 'ios' ? 22 : 14,
          height: 66,
          paddingTop: 8,
          paddingBottom: 8,
          borderRadius: Radii.xl + 4,
          borderTopWidth: 0,
          backgroundColor: 'transparent',
          ...(Platform.OS === 'android' ? { elevation: 0 } : Shadow.elevated),
        },
        tabBarBackground: () => (
          <View style={StyleSheet.absoluteFill}>
            <GlassSurface
              variant="elevated"
              intensity={72}
              borderRadius={Radii.xl + 4}
              fill
              contentStyle={StyleSheet.absoluteFill}
            >
              <View />
            </GlassSurface>
          </View>
        ),
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '800',
          letterSpacing: 0.1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Pedidos',
          tabBarIcon: ({ color, size }) => <Icon name="orders" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: 'Alertas',
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: Colors.danger,
            color: Colors.textInverse,
            fontSize: 11,
            fontWeight: '800',
          },
          tabBarIcon: ({ color, size }) => <Icon name="alerts" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="inventory"
        options={{
          title: 'Inventario',
          tabBarIcon: ({ color, size }) => <Icon name="inventory" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="logistics"
        options={{
          title: 'Logística',
          tabBarIcon: ({ color, size }) => <Icon name="logistics" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
