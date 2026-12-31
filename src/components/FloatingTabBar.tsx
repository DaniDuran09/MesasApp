import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { type Tabs, useRouter } from 'expo-router';
import React, { type ComponentProps, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { EmptyState, ModalSheet } from '@/components/ModalSheet';
import { OrderStatusBadge } from '@/components/StatusBadge';
import { WarmInput } from '@/components/WarmInput';
import { Colors, formatMXN, Radii, Shadow, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';

type ExpoTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const WEB_CAPSULE_BLUR = (
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(26px)',
        WebkitBackdropFilter: 'blur(26px)',
      } as unknown as ViewStyle)
    : undefined
);

type NavSlot =
  | { kind: 'route'; routeName: string; label: string; icon: IconName }
  | { kind: 'search'; label: string; icon: IconName };

const NAV_SLOTS: NavSlot[] = [
  { kind: 'route', routeName: 'index', label: 'Pedidos', icon: 'orders' },
  { kind: 'route', routeName: 'inventory', label: 'Inventario', icon: 'inventory' },
  { kind: 'search', label: 'Buscar', icon: 'search' },
  { kind: 'route', routeName: 'alerts', label: 'Alertas', icon: 'alerts' },
  { kind: 'route', routeName: 'logistics', label: 'Negocio', icon: 'user' },
];

export function FloatingTabBar({ state, emitter, navigateToTab, insets }: ExpoTabBarProps) {
  const router = useRouter();
  const { alerts, orders, products, packages } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const unreadCount = alerts.filter((a) => !a.read).length;
  const activeRouteName = state.routes[state.index]?.name;

  const matchingOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders.slice(0, 4);
    return orders
      .filter(
        (o) =>
          o.folio.toLowerCase().includes(q) ||
          o.customer.name.toLowerCase().includes(q) ||
          o.zoneName.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [orders, query]);

  const matchingProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) =>
        `${p.name} ${p.sku ?? ''} ${p.category}`.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [products, query]);

  const matchingPackages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return packages
      .filter((pkg) =>
        `${pkg.name} ${pkg.description}`.toLowerCase().includes(q)
      )
      .slice(0, 3);
  }, [packages, query]);

  return (
    <>
      <View
        style={[styles.floatingOuter, { bottom: Math.max(14, insets?.bottom ? insets.bottom + 4 : 16) }]}
        pointerEvents="box-none"
      >
        <View style={[styles.capsule, WEB_CAPSULE_BLUR]}>
          {Platform.OS === 'ios' ? (
            <BlurView intensity={44} tint="dark" style={StyleSheet.absoluteFill} />
          ) : null}

          <View style={styles.row}>
            {NAV_SLOTS.map((slot) => {
              if (slot.kind === 'search') {
                return (
                  <Pressable
                    key="nav-search"
                    onPress={() => setSearchOpen(true)}
                    style={({ pressed }) => [styles.slot, pressed && { opacity: 0.78 }]}
                    accessibilityRole="button"
                    accessibilityLabel="Buscar pedidos e inventario"
                  >
                    <View style={styles.searchButton}>
                      <LinearGradient
                        colors={Colors.brandGradientSoft}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                      <Icon name="search" size={18} color={Colors.text} />
                    </View>
                    <Text style={styles.label} numberOfLines={1}>
                      {slot.label}
                    </Text>
                  </Pressable>
                );
              }

              const active = activeRouteName === slot.routeName;
              const isAlerts = slot.routeName === 'alerts';

              return (
                <Pressable
                  key={slot.routeName}
                  onPress={() => {
                    const targetIndex = state.routes.findIndex((r) => r.name === slot.routeName);
                    if (targetIndex < 0) return;
                    const route = state.routes[targetIndex];
                    const event = emitter.emit({
                      type: 'tabPress',
                      target: route.key,
                      canPreventDefault: true,
                    });
                    if (!active && !event.defaultPrevented) {
                      navigateToTab(route.key);
                    }
                  }}
                  style={({ pressed }) => [styles.slot, pressed && { opacity: 0.75 }]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={slot.label}
                >
                  <View style={[styles.iconPill, active && styles.iconPillActive]}>
                    <Icon
                      name={slot.icon}
                      size={19}
                      color={active ? Colors.text : Colors.textSecondary}
                    />
                    {isAlerts && unreadCount > 0 ? (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text
                    style={[styles.label, active && styles.labelActive]}
                    numberOfLines={1}
                  >
                    {slot.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Quick Global Search Sheet */}
      <ModalSheet
        visible={searchOpen}
        title="Búsqueda rápida"
        subtitle="Salta directo a un pedido, cliente, zona o artículo"
        onClose={() => setSearchOpen(false)}
      >
        <WarmInput
          leftIcon="search"
          value={query}
          onChangeText={setQuery}
          placeholder="Folio SA-1042, cliente, silla..."
          autoFocus={false}
          rightAdornment={
            query.length > 0 ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Icon name="close" size={15} color={Colors.textSecondary} />
              </Pressable>
            ) : null
          }
        />

        <Text style={styles.modalSection}>
          {query.trim() ? `Pedidos (${matchingOrders.length})` : 'Pedidos recientes'}
        </Text>
        {matchingOrders.length === 0 ? (
          <EmptyState
            icon="orders"
            title="Sin pedidos coincidentes"
            message="Prueba con otro nombre, folio o zona."
          />
        ) : (
          <View style={styles.resultList}>
            {matchingOrders.map((order) => (
              <Pressable
                key={order.id}
                onPress={() => {
                  setSearchOpen(false);
                  router.push(`/admin/orders/${order.id}`);
                }}
                style={({ pressed }) => [styles.resultRow, pressed && { opacity: 0.78 }]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.resultTop}>
                    <Text style={styles.resultFolio}>{order.folio}</Text>
                    <OrderStatusBadge status={order.status} />
                  </View>
                  <Text style={styles.resultName} numberOfLines={1}>
                    {order.customer.name}
                  </Text>
                  <Text style={styles.resultMeta} numberOfLines={1}>
                    {order.zoneName} · {formatMXN(order.totalAmount)}
                  </Text>
                </View>
                <Icon name="chevronRight" size={16} color={Colors.textSecondary} />
              </Pressable>
            ))}
          </View>
        )}

        {matchingProducts.length > 0 ? (
          <>
            <Text style={[styles.modalSection, { marginTop: Spacing.sm }]}>
              Artículos ({matchingProducts.length})
            </Text>
            <View style={styles.resultList}>
              {matchingProducts.map((prod) => (
                <Pressable
                  key={prod.id}
                  onPress={() => {
                    setSearchOpen(false);
                    setQuery('');
                    router.push({
                      pathname: '/admin/inventory',
                      params: { productId: prod.id, q: prod.name },
                    });
                  }}
                  style={({ pressed }) => [styles.resultRow, pressed && { opacity: 0.78 }]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.resultName} numberOfLines={1}>
                      {prod.name}
                    </Text>
                    <Text style={styles.resultMeta}>
                      {prod.category} · {formatMXN(prod.dailyPrice)}/día
                    </Text>
                  </View>
                  <Icon name="chevronRight" size={16} color={Colors.textSecondary} />
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        {matchingPackages.length > 0 ? (
          <>
            <Text style={[styles.modalSection, { marginTop: Spacing.sm }]}>
              Paquetes ({matchingPackages.length})
            </Text>
            <View style={styles.resultList}>
              {matchingPackages.map((pkg) => (
                <Pressable
                  key={pkg.id}
                  onPress={() => {
                    setSearchOpen(false);
                    setQuery('');
                    router.push({
                      pathname: '/admin/inventory',
                      params: { tab: 'packages', packageId: pkg.id, q: pkg.name },
                    });
                  }}
                  style={({ pressed }) => [styles.resultRow, pressed && { opacity: 0.78 }]}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.resultName} numberOfLines={1}>
                      {pkg.name}
                    </Text>
                    <Text style={styles.resultMeta}>
                      Paquete · {formatMXN(pkg.bundlePrice)}/24h
                    </Text>
                  </View>
                  <Icon name="chevronRight" size={16} color={Colors.textSecondary} />
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </ModalSheet>
    </>
  );
}

const styles = StyleSheet.create({
  floatingOuter: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: Platform.OS === 'ios' ? 20 : 14,
    alignItems: 'center',
  },
  capsule: {
    width: '100%',
    maxWidth: 460,
    height: 68,
    borderRadius: Radii.pill,
    backgroundColor:
      Platform.OS === 'ios' ? 'rgba(20, 20, 24, 0.72)' : 'rgba(18, 18, 22, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
    ...Shadow.elevated,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  slot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    minHeight: 54,
  },
  iconPill: {
    width: 40,
    height: 30,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  searchButton: {
    width: 36,
    height: 32,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  label: {
    fontSize: 10,
    lineHeight: 13,
    height: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  labelActive: {
    color: Colors.text,
    fontWeight: '700',
  },
  badge: {
    position: 'absolute',
    top: -1,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: Colors.coralStrong,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#0A0A0A',
  },
  badgeText: {
    ...Typography.numeric,
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalSection: {
    ...Typography.overline,
    marginTop: 2,
  },
  resultList: {
    gap: Spacing.sm,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  resultTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  resultFolio: {
    ...Typography.numeric,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  resultName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  resultMeta: {
    ...Typography.numeric,
    fontSize: 12,
    color: Colors.textSecondary,
  },
});
