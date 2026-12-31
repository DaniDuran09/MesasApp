import { Tabs } from 'expo-router';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { Colors } from '@/constants/theme';

export default function AdminTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: {
          backgroundColor: Colors.background,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Pedidos' }} />
      <Tabs.Screen name="inventory" options={{ title: 'Inventario' }} />
      <Tabs.Screen name="alerts" options={{ title: 'Alertas' }} />
      <Tabs.Screen name="logistics" options={{ title: 'Negocio' }} />
    </Tabs>
  );
}
