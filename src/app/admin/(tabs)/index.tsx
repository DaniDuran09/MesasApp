import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Card } from '@/components/Card';
import { CountdownPill } from '@/components/CountdownPill';
import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { EmptyState } from '@/components/ModalSheet';
import { Badge, OrderStatusBadge } from '@/components/StatusBadge';
import { WarmInput } from '@/components/WarmInput';
import { Colors, formatMXN, Radii, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';
import type { OrderStatus } from '@/types';

const FILTER_OPTIONS: { key: 'all' | OrderStatus; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'pre_reserved', label: 'Pre-reservados' },
  { key: 'confirmed', label: 'Confirmados' },
  { key: 'assigned', label: 'Asignados' },
  { key: 'in_route', label: 'En ruta' },
  { key: 'delivered', label: 'Entregados' },
  { key: 'in_pickup', label: 'En recolección' },
  { key: 'closed', label: 'Cerrados' },
  { key: 'expired', label: 'Vencidos' },
  { key: 'cancelled', label: 'Cancelados' },
  { key: 'draft', label: 'Borradores' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function AdminOrdersScreen() {
  const router = useRouter();
  const {
    currentUser,
    orders,
    fulfillments,
    alerts,
    users,
    vehicles,
    apiMode,
    confirmPreReservation,
    logout,
  } = useApp();

  const [selectedFilter, setSelectedFilter] = useState<'all' | OrderStatus>('all');
  const [search, setSearch] = useState('');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const employees = useMemo(() => users.filter((u) => u.role === 'employee'), [users]);
  const myAssignedRoutesCount = useMemo(
    () =>
      currentUser ? fulfillments.filter((f) => f.employeeId === currentUser.id).length : 0,
    [currentUser, fulfillments]
  );
  const unreadAlerts = useMemo(() => alerts.filter((a) => !a.read).length, [alerts]);

  const heroCarouselItems = useMemo(() => {
    const preReservedOrders = orders.filter((o) => o.status === 'pre_reserved');
    const preIds = new Set(preReservedOrders.map((o) => o.id));
    const urgentAlertOrders = alerts
      .filter((a) => !a.read && !preIds.has(a.orderId))
      .map((a) => ({
        alert: a,
        order: orders.find((o) => o.id === a.orderId) ?? null,
      }))
      .filter((x) => x.order !== null);

    return [
      ...preReservedOrders.map((order) => ({
        kind: 'pre_reserved' as const,
        key: `pre-${order.id}`,
        order,
        alert: null,
      })),
      ...urgentAlertOrders.map(({ alert, order }) => ({
        kind: 'alert' as const,
        key: `alert-${alert.id}`,
        order: order!,
        alert,
      })),
    ];
  }, [orders, alerts]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (selectedFilter !== 'all' && o.status !== selectedFilter) return false;
      if (!q) return true;
      return (
        o.folio.toLowerCase().includes(q) ||
        o.customer.name.toLowerCase().includes(q) ||
        o.zoneName.toLowerCase().includes(q)
      );
    });
  }, [orders, selectedFilter, search]);

  const handleQuickConfirm = async (orderId: string) => {
    setConfirmingId(orderId);
    try {
      await confirmPreReservation(orderId);
    } finally {
      setConfirmingId(null);
    }
  };

  return (
    <AmbientBackground>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Top Brand & Owner Header */}
          <View style={styles.topBar}>
            <View style={styles.brandRow}>
              <LinearGradient
                colors={Colors.brandGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.brandMark}
              >
                <Icon name="chair" size={19} color="#0A0A0A" />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={styles.brandTitle} numberOfLines={1}>
                  SillitasApp
                </Text>
                <Text style={styles.brandMeta} numberOfLines={1}>
                  {currentUser?.tenantName ?? 'Mi Negocio'} ·{' '}
                  {apiMode === 'live' ? 'LIVE' : 'LOCAL'}
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <Pressable
                onPress={() => router.push('/admin/alerts')}
                style={({ pressed }) => [styles.circleGlassBtn, pressed && { opacity: 0.78 }]}
                accessibilityRole="button"
                accessibilityLabel="Notificaciones y alertas"
              >
                <Icon name="alerts" size={18} color={Colors.text} />
                {unreadAlerts > 0 ? <View style={styles.bellDot} /> : null}
              </Pressable>

              <Pressable
                onPress={() => router.push('/admin/logistics')}
                style={({ pressed }) => [styles.ownerAvatarPress, pressed && { opacity: 0.8 }]}
                accessibilityRole="button"
                accessibilityLabel="Perfil de negocio y logística"
              >
                <LinearGradient
                  colors={Colors.brandGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.ownerAvatarRing}
                >
                  <View style={styles.ownerAvatarInner}>
                    <Text style={styles.ownerAvatarText}>
                      {currentUser?.avatarInitials ?? 'AD'}
                    </Text>
                  </View>
                </LinearGradient>
              </Pressable>

              <Pressable
                onPress={() => {
                  void logout().then(() => router.replace('/login'));
                }}
                style={({ pressed }) => [styles.circleGlassBtn, pressed && { opacity: 0.75 }]}
                accessibilityRole="button"
                accessibilityLabel="Cerrar sesión"
              >
                <Icon name="logout" size={17} color={Colors.textSecondary} />
              </Pressable>
            </View>
          </View>

          {/* Horizontal Quick Access & Team Status Strip */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.teamRow}
          >
            <Pressable
              onPress={() => router.push('/admin/orders/new')}
              style={({ pressed }) => [styles.teamItem, pressed && { opacity: 0.84 }]}
              accessibilityRole="button"
              accessibilityLabel="Cotizar y pre-reservar"
            >
              <LinearGradient
                colors={Colors.brandGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.quickQuoteCircle}
              >
                <Icon name="plus" size={22} color="#0A0A0A" />
              </LinearGradient>
              <Text style={styles.teamLabelPrimary} numberOfLines={1}>
                Cotizar
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/employee')}
              style={({ pressed }) => [styles.teamItem, pressed && { opacity: 0.84 }]}
              accessibilityRole="button"
              accessibilityLabel="Mis entregas y hoja de ruta"
            >
              <View style={styles.teamAvatarWrap}>
                <View
                  style={[
                    styles.teamAvatarCircle,
                    myAssignedRoutesCount > 0 && {
                      borderColor: Colors.mintBorder,
                      backgroundColor: Colors.mintSoft,
                    },
                  ]}
                >
                  <Icon
                    name="route"
                    size={20}
                    color={myAssignedRoutesCount > 0 ? Colors.mint : Colors.text}
                  />
                </View>
                {myAssignedRoutesCount > 0 ? (
                  <View style={[styles.statusDot, { backgroundColor: Colors.mintStrong }]} />
                ) : null}
              </View>
              <Text style={styles.teamLabel} numberOfLines={1}>
                {myAssignedRoutesCount > 0 ? `Rutas (${myAssignedRoutesCount})` : 'Mis rutas'}
              </Text>
            </Pressable>

            {employees.map((emp) => (
              <Pressable
                key={emp.id}
                onPress={() => router.push('/admin/logistics')}
                style={({ pressed }) => [styles.teamItem, pressed && { opacity: 0.8 }]}
              >
                <View style={styles.teamAvatarWrap}>
                  <View style={styles.teamAvatarCircle}>
                    <Text style={styles.teamInitials}>{emp.avatarInitials}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: emp.active ? Colors.mintStrong : Colors.textMuted },
                    ]}
                  />
                </View>
                <Text style={styles.teamLabel} numberOfLines={1}>
                  {emp.name.split(' ')[0]}
                </Text>
              </Pressable>
            ))}

            {vehicles.map((veh) => (
              <Pressable
                key={veh.id}
                onPress={() => router.push('/admin/logistics')}
                style={({ pressed }) => [styles.teamItem, pressed && { opacity: 0.8 }]}
              >
                <View style={styles.teamAvatarWrap}>
                  <View style={styles.teamAvatarCircle}>
                    <Icon name="truck" size={19} color={Colors.text} />
                  </View>
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor:
                          veh.status === 'disponible'
                            ? Colors.mintStrong
                            : veh.status === 'en_ruta'
                              ? Colors.coralStrong
                              : Colors.coralWarm,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.teamLabel} numberOfLines={1}>
                  {veh.plates}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Hero Carousel: Pre-reservas por confirmar y Alertas */}
          {heroCarouselItems.length > 0 ? (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>Por confirmar y alertas</Text>
                <Badge
                  label={`${heroCarouselItems.length} prioritario${heroCarouselItems.length === 1 ? '' : 's'}`}
                  bg={Colors.coralSoft}
                  text={Colors.coralWarm}
                  border={Colors.coralBorder}
                />
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                contentContainerStyle={styles.carouselRow}
              >
                {heroCarouselItems.map((entry) => {
                  const { order, alert, kind } = entry;
                  const firstItem = order.items[0];
                  const totalPieces = order.items.reduce((s, i) => s + i.quantity, 0);
                  const summaryText = firstItem
                    ? `${totalPieces} pzas · ${firstItem.name} • ${order.zoneName}`
                    : `${order.zoneName}`;

                  return (
                    <Pressable
                      key={entry.key}
                      onPress={() => router.push(`/admin/orders/${order.id}`)}
                      style={({ pressed }) => [styles.heroCardWrap, pressed && { opacity: 0.92 }]}
                    >
                      <GlassSurface
                        variant="elevated"
                        borderRadius={Radii.xl}
                        style={styles.heroCardBorder}
                        contentStyle={styles.heroCardContent}
                      >
                        <LinearGradient
                          colors={[
                            kind === 'pre_reserved'
                              ? 'rgba(255, 107, 74, 0.22)'
                              : 'rgba(196, 181, 253, 0.20)',
                            'rgba(10, 10, 10, 0.0)',
                          ]}
                          start={{ x: 0.9, y: 0 }}
                          end={{ x: 0.1, y: 0.85 }}
                          style={StyleSheet.absoluteFill}
                        />

                        {/* Hero Card Top Row */}
                        <View style={styles.heroTopRow}>
                          <View style={styles.heroClientMeta}>
                            <View style={styles.heroAvatar}>
                              <Text style={styles.heroAvatarText}>
                                {getInitials(order.customer.name)}
                              </Text>
                            </View>
                            <View>
                              <Text style={styles.heroFolio}>#{order.folio}</Text>
                              <Text style={styles.heroAmount}>
                                {formatMXN(order.totalAmount)}
                              </Text>
                            </View>
                          </View>

                          {kind === 'pre_reserved' ? (
                            <Pressable
                              disabled={confirmingId === order.id}
                              onPress={(e) => {
                                e.stopPropagation();
                                void handleQuickConfirm(order.id);
                              }}
                              style={({ pressed }) => [
                                styles.heroActionPill,
                                pressed && { opacity: 0.8 },
                              ]}
                            >
                              <Text style={styles.heroActionPillText}>
                                {confirmingId === order.id ? '...' : 'Confirmar'}
                              </Text>
                            </Pressable>
                          ) : (
                            <Pressable
                              onPress={() => router.push(`/admin/orders/${order.id}`)}
                              style={({ pressed }) => [
                                styles.heroActionPill,
                                pressed && { opacity: 0.8 },
                              ]}
                            >
                              <Text style={styles.heroActionPillText}>Revisar</Text>
                            </Pressable>
                          )}
                        </View>

                        {/* Hero Card Bottom Summary */}
                        <View style={styles.heroBottom}>
                          <Text style={styles.heroClientName} numberOfLines={1}>
                            {order.customer.name}
                          </Text>
                          <Text style={styles.heroSummary} numberOfLines={2}>
                            {alert ? alert.title : summaryText}
                          </Text>

                          <View style={styles.heroPills}>
                            <OrderStatusBadge status={order.status} />
                            {order.status === 'pre_reserved' && order.expiresAt ? (
                              <CountdownPill expiresAt={order.expiresAt} />
                            ) : (
                              <Badge
                                label={order.eventDateLabel}
                                bg={Colors.skySoft}
                                text={Colors.sky}
                                border={Colors.skyBorder}
                              />
                            )}
                          </View>
                        </View>
                      </GlassSurface>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          {/* Search & Status Filter Pills */}
          <WarmInput
            leftIcon="search"
            placeholder="Buscar folio, cliente o zona..."
            value={search}
            onChangeText={setSearch}
            rightAdornment={
              search.length > 0 ? (
                <Pressable onPress={() => setSearch('')} hitSlop={8}>
                  <Icon name="close" size={15} color={Colors.textSecondary} />
                </Pressable>
              ) : null
            }
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = selectedFilter === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setSelectedFilter(opt.key)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Bottom Section: Upcoming Events & Orders */}
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Próximos eventos y pedidos</Text>
            <Text style={styles.countLabel}>{filteredOrders.length}</Text>
          </View>

          {filteredOrders.length === 0 ? (
            <EmptyState
              icon="orders"
              title="Sin pedidos con este filtro"
              message="Prueba limpiando la búsqueda o seleccionando otro estado."
            />
          ) : (
            <View style={styles.ordersList}>
              {filteredOrders.map((order) => {
                const totalPieces = order.items.reduce((sum, i) => sum + i.quantity, 0);
                const needsDispatch =
                  order.status === 'confirmed' ||
                  (order.status === 'assigned' && !order.assignedEmployeeId);

                return (
                  <Card
                    key={order.id}
                    onPress={() => router.push(`/admin/orders/${order.id}`)}
                  >
                    {/* Top Row: Sky-Blue Date Tag + Status Badge */}
                    <View style={styles.orderTop}>
                      <View style={styles.datePill}>
                        <Icon name="calendar" size={12} color={Colors.sky} />
                        <Text style={styles.datePillText}>{order.eventDateLabel}</Text>
                      </View>
                      <OrderStatusBadge status={order.status} />
                    </View>

                    <View style={styles.customerRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.customerName} numberOfLines={1}>
                          {order.customer.name}
                        </Text>
                        <Text style={styles.orderSub} numberOfLines={1}>
                          #{order.folio} · {order.eventTimeLabel} · {order.zoneName}
                        </Text>
                      </View>
                      <Text style={styles.totalAmount}>{formatMXN(order.totalAmount)}</Text>
                    </View>

                    {/* Alert / Operational Tags */}
                    {(order.status === 'pre_reserved' && order.expiresAt) ||
                    order.modificationRequest?.status === 'pending' ||
                    order.escalated ||
                    (order.damageReports.length > 0 && order.status !== 'closed') ? (
                      <View style={styles.pillRow}>
                        {order.status === 'pre_reserved' && order.expiresAt ? (
                          <CountdownPill expiresAt={order.expiresAt} />
                        ) : null}
                        {order.modificationRequest?.status === 'pending' ? (
                          <Badge
                            label="Modificación pendiente"
                            bg={Colors.purpleSoft}
                            text={Colors.lilac}
                            border={Colors.primaryBorder}
                          />
                        ) : null}
                        {order.escalated ? (
                          <Badge
                            label="Escalado a atención"
                            bg={Colors.coralSoft}
                            text={Colors.coralWarm}
                            border={Colors.coralBorder}
                          />
                        ) : null}
                        {order.damageReports.length > 0 && order.status !== 'closed' ? (
                          <Badge
                            label={`${order.damageReports.length} merma${order.damageReports.length === 1 ? '' : 's'}`}
                            bg={Colors.warningSoft}
                            text={Colors.warningDark}
                            border={Colors.warningBorder}
                          />
                        ) : null}
                      </View>
                    ) : null}

                    {/* Footer: Pieces / Balance + Quick Assign CTA or Detail Link */}
                    <View style={styles.orderFooter}>
                      <Text style={styles.itemsCount}>
                        {totalPieces} piezas ·{' '}
                        {order.balanceDue > 0
                          ? `Saldo: ${formatMXN(order.balanceDue)}`
                          : 'Liquidado'}
                      </Text>
                      {needsDispatch ? (
                        <View style={styles.quickAssignPill}>
                          <Icon name="truck" size={13} color={Colors.sky} />
                          <Text style={styles.quickAssignText}>Asignar</Text>
                        </View>
                      ) : (
                        <View style={styles.viewDetail}>
                          <Text style={styles.viewDetailText}>Ver detalle</Text>
                          <Icon name="chevronRight" size={15} color={Colors.lilac} />
                        </View>
                      )}
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </AmbientBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: 116,
    gap: Spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    flex: 1,
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  brandMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  circleGlassBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.coralStrong,
    borderWidth: 1.5,
    borderColor: Colors.background,
  },
  ownerAvatarPress: {
    borderRadius: 20,
  },
  ownerAvatarRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerAvatarInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerAvatarText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  teamRow: {
    gap: Spacing.md,
    paddingVertical: 2,
  },
  teamItem: {
    alignItems: 'center',
    width: 60,
    gap: 6,
  },
  quickQuoteCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamLabelPrimary: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.lilac,
  },
  teamAvatarWrap: {
    position: 'relative',
  },
  teamAvatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamInitials: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  statusDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: Colors.background,
  },
  teamLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  sectionBlock: {
    gap: Spacing.sm + 4,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.sectionTitle,
  },
  countLabel: {
    ...Typography.numeric,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  carouselRow: {
    gap: Spacing.md,
    paddingVertical: 2,
  },
  heroCardWrap: {
    width: 288,
  },
  heroCardBorder: {
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  heroCardContent: {
    padding: Spacing.lg + 2,
    minHeight: 196,
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  heroClientMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
  },
  heroAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAvatarText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  heroFolio: {
    ...Typography.numeric,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  heroAmount: {
    ...Typography.numeric,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  heroActionPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
  },
  heroActionPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  heroBottom: {
    gap: 5,
  },
  heroClientName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  heroSummary: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  heroPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  filterRow: {
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: '#F7F7F8',
    borderColor: '#F7F7F8',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: '#0A0A0A',
    fontWeight: '700',
  },
  ordersList: {
    gap: Spacing.md,
  },
  orderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.skySoft,
    borderColor: Colors.skyBorder,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
  },
  datePillText: {
    ...Typography.numeric,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.sky,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  customerName: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  orderSub: {
    ...Typography.numeric,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  totalAmount: {
    ...Typography.numeric,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  orderFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  itemsCount: {
    ...Typography.numeric,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  quickAssignPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.skySoft,
    borderWidth: 1,
    borderColor: Colors.skyBorder,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 5,
  },
  quickAssignText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.sky,
  },
  viewDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewDetailText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.lilac,
  },
});
