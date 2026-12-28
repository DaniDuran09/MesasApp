import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Card } from '@/components/Card';
import { CountdownPill } from '@/components/CountdownPill';
import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { EmptyState } from '@/components/ModalSheet';
import { Badge, OrderStatusBadge } from '@/components/StatusBadge';
import { Colors, formatMXN, Radii, Shadow, Spacing } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';
import type { OrderStatus } from '@/types';

const FILTER_OPTIONS: { key: 'all' | OrderStatus; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'pre_reserved', label: 'Pre-reservados' },
  { key: 'confirmed', label: 'Confirmados' },
  { key: 'assigned', label: 'Asignados' },
  { key: 'in_route', label: 'En ruta' },
  { key: 'in_pickup', label: 'En recolección' },
  { key: 'closed', label: 'Cerrados' },
  { key: 'expired', label: 'Vencidos' },
  { key: 'draft', label: 'Borradores' },
];

export default function AdminOrdersScreen() {
  const router = useRouter();
  const { currentUser, orders, alerts, logout } = useApp();
  const [selectedFilter, setSelectedFilter] = useState<'all' | OrderStatus>('all');
  const [search, setSearch] = useState('');

  const stats = useMemo(() => {
    const preReserved = orders.filter((o) => o.status === 'pre_reserved').length;
    const activeOps = orders.filter((o) =>
      ['confirmed', 'assigned', 'loading', 'in_route', 'delivered'].includes(o.status)
    ).length;
    const pendingClose = orders.filter((o) => o.status === 'in_pickup').length;
    const unreadAlerts = alerts.filter((a) => !a.read).length;
    return { preReserved, activeOps, pendingClose, unreadAlerts };
  }, [orders, alerts]);

  const urgentPreReservation = useMemo(
    () => orders.find((o) => o.status === 'pre_reserved' && o.expiresAt) ?? null,
    [orders]
  );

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

  return (
    <AmbientBackground>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <GlassSurface
                variant="subtle"
                borderRadius={Radii.pill}
                style={styles.roleTagWrap}
                contentStyle={styles.roleTag}
              >
                <Icon name="shield" size={12} color={Colors.primaryDark} />
                <Text style={styles.roleTagText}>ADMINISTRADOR</Text>
              </GlassSurface>
              <Text style={styles.greeting}>
                Hola, {currentUser?.name.split(' ')[0] ?? 'Admin'}
              </Text>
              <Text style={styles.subtitle}>Tablero de pedidos y operación diaria</Text>
            </View>
            <Pressable
              onPress={() => {
                logout();
                router.replace('/login');
              }}
              style={styles.logoutBtn}
              accessibilityRole="button"
              accessibilityLabel="Cerrar sesión"
            >
              <Icon name="logout" size={20} color={Colors.textSecondary} />
            </Pressable>
          </View>

          {/* KPI Glass Row */}
          <View style={styles.kpiRow}>
            <Pressable onPress={() => setSelectedFilter('pre_reserved')} style={styles.kpiPress}>
              <GlassSurface borderRadius={Radii.md} contentStyle={styles.kpiCard}>
                <Text style={[styles.kpiNum, { color: Colors.warningDark }]}>
                  {stats.preReserved}
                </Text>
                <Text style={styles.kpiLabel}>Pre-reservas</Text>
              </GlassSurface>
            </Pressable>
            <Pressable onPress={() => setSelectedFilter('confirmed')} style={styles.kpiPress}>
              <GlassSurface borderRadius={Radii.md} contentStyle={styles.kpiCard}>
                <Text style={[styles.kpiNum, { color: Colors.primaryDark }]}>
                  {stats.activeOps}
                </Text>
                <Text style={styles.kpiLabel}>Operación</Text>
              </GlassSurface>
            </Pressable>
            <Pressable onPress={() => setSelectedFilter('in_pickup')} style={styles.kpiPress}>
              <GlassSurface borderRadius={Radii.md} contentStyle={styles.kpiCard}>
                <Text style={[styles.kpiNum, { color: Colors.purple }]}>
                  {stats.pendingClose}
                </Text>
                <Text style={styles.kpiLabel}>Por cerrar</Text>
              </GlassSurface>
            </Pressable>
            <Pressable onPress={() => router.push('/admin/alerts')} style={styles.kpiPress}>
              <GlassSurface borderRadius={Radii.md} contentStyle={styles.kpiCard}>
                <Text style={[styles.kpiNum, { color: Colors.dangerDark }]}>
                  {stats.unreadAlerts}
                </Text>
                <Text style={styles.kpiLabel}>Alertas</Text>
              </GlassSurface>
            </Pressable>
          </View>

          {/* Urgent Pre-reservation Highlight */}
          {urgentPreReservation ? (
            <Card
              elevated
              onPress={() => router.push(`/admin/orders/${urgentPreReservation.id}`)}
              style={styles.urgentBanner}
            >
              <View style={styles.urgentTop}>
                <View style={styles.urgentIcon}>
                  <Icon name="warning" size={18} color={Colors.warningDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.urgentTitle}>
                    Pre-reserva por vencer · {urgentPreReservation.folio}
                  </Text>
                  <Text style={styles.urgentSubtitle}>
                    {urgentPreReservation.customer.name} ·{' '}
                    {formatMXN(urgentPreReservation.totalAmount)}
                  </Text>
                </View>
                <Icon name="chevronRight" size={20} color={Colors.warningDark} />
              </View>
              {urgentPreReservation.expiresAt ? (
                <CountdownPill expiresAt={urgentPreReservation.expiresAt} />
              ) : null}
            </Card>
          ) : null}

          {/* Glass Search */}
          <GlassSurface borderRadius={Radii.md} contentStyle={styles.searchWrap}>
            <Icon name="search" size={18} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar folio, cliente o zona..."
              placeholderTextColor={Colors.textMuted}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 ? (
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <Icon name="close" size={16} color={Colors.textMuted} />
              </Pressable>
            ) : null}
          </GlassSurface>

          {/* Filter Chips */}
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

          {/* Orders List */}
          <View style={styles.listHeader}>
            <Text style={styles.sectionTitle}>Pedidos ({filteredOrders.length})</Text>
          </View>

          {filteredOrders.length === 0 ? (
            <EmptyState
              icon="orders"
              title="Sin pedidos con este filtro"
              message="Prueba limpiando la búsqueda o seleccionando otro estado."
            />
          ) : (
            <View style={styles.ordersList}>
              {filteredOrders.map((order) => (
                <Card
                  key={order.id}
                  onPress={() => router.push(`/admin/orders/${order.id}`)}
                >
                  <View style={styles.orderTop}>
                    <View style={styles.folioRow}>
                      <Text style={styles.folio}>{order.folio}</Text>
                      <OrderStatusBadge status={order.status} />
                    </View>
                    <Text style={styles.totalAmount}>{formatMXN(order.totalAmount)}</Text>
                  </View>

                  <Text style={styles.customerName}>{order.customer.name}</Text>

                  <View style={styles.metaRow}>
                    <Icon name="calendar" size={14} color={Colors.textMuted} />
                    <Text style={styles.metaText}>
                      {order.eventDateLabel} · {order.eventTimeLabel}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Icon name="pin" size={14} color={Colors.textMuted} />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {order.zoneName}
                    </Text>
                  </View>

                  {/* Contextual pills */}
                  <View style={styles.pillRow}>
                    {order.status === 'pre_reserved' && order.expiresAt ? (
                      <CountdownPill expiresAt={order.expiresAt} />
                    ) : null}
                    {order.modificationRequest?.status === 'pending' ? (
                      <Badge
                        label="Modificación pendiente"
                        bg={Colors.indigoSoft}
                        text={Colors.indigo}
                        border="#C7D2FE"
                      />
                    ) : null}
                    {order.escalated ? (
                      <Badge
                        label="Escalado a atención"
                        bg={Colors.dangerSoft}
                        text={Colors.dangerDark}
                        border={Colors.dangerBorder}
                      />
                    ) : null}
                    {order.damageReports.length > 0 && order.status !== 'closed' ? (
                      <Badge
                        label={`${order.damageReports.length} reporte${order.damageReports.length === 1 ? '' : 's'} daño/faltante`}
                        bg={Colors.warningSoft}
                        text={Colors.warningDark}
                        border={Colors.warningBorder}
                      />
                    ) : null}
                  </View>

                  <View style={styles.orderFooter}>
                    <Text style={styles.itemsCount}>
                      {order.items.reduce((sum, i) => sum + i.quantity, 0)} piezas ·{' '}
                      {order.balanceDue > 0
                        ? `Saldo: ${formatMXN(order.balanceDue)}`
                        : 'Liquidado'}
                    </Text>
                    <View style={styles.viewDetail}>
                      <Text style={styles.viewDetailText}>Ver detalle</Text>
                      <Icon name="chevronRight" size={16} color={Colors.primary} />
                    </View>
                  </View>
                </Card>
              ))}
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
    padding: Spacing.lg,
    paddingBottom: 112,
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  roleTagWrap: {
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  roleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
  },
  roleTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primaryDark,
    letterSpacing: 0.6,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.glassSurfaceStrong,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  kpiPress: {
    flex: 1,
  },
  kpiCard: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xs,
    alignItems: 'center',
  },
  kpiNum: {
    fontSize: 22,
    fontWeight: '900',
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  urgentBanner: {
    borderColor: Colors.warningBorder,
  },
  urgentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
  },
  urgentIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(254, 243, 199, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  urgentTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.warningDark,
  },
  urgentSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
  },
  filterRow: {
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.glassSurface,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: 'rgba(191, 219, 254, 0.8)',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: Colors.textInverse,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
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
  folioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexShrink: 1,
  },
  folio: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.text,
  },
  totalAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  orderFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    marginTop: 2,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.22)',
  },
  itemsCount: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  viewDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewDetailText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
});
