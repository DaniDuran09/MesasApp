import { LinearGradient } from 'expo-linear-gradient';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ConnectivityBanner } from '@/components/ConnectivityBanner';
import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { EmptyState } from '@/components/ModalSheet';
import { FulfillmentStatusBadge } from '@/components/StatusBadge';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';

export default function EmployeeRouteSheetScreen() {
  const router = useRouter();
  const { currentUser, fulfillments, vehicles, outbox, isOnline, logout } = useApp();

  const isAdminSession =
    currentUser?.role === 'admin' || currentUser?.apiRole === 'superadmin';
  const myRoutes = fulfillments.filter((f) =>
    currentUser ? f.employeeId === currentUser.id : true
  );
  const deliveriesCount = myRoutes.filter((f) => f.taskType === 'delivery').length;
  const pickupsCount = myRoutes.filter((f) => f.taskType === 'pickup').length;
  const pendingOutbox = outbox.filter(
    (m) => m.status === 'pending' || m.status === 'failed' || m.status === 'syncing'
  ).length;
  const myVehicle =
    vehicles.find((v) => v.id === myRoutes[0]?.vehicleId) ??
    vehicles.find((v) => v.defaultDriverId === currentUser?.id) ??
    vehicles[0];

  const openMaps = (lat: number, lng: number, address: string, mapsUrl?: string | null) => {
    const url =
      mapsUrl?.trim() || `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    Linking.openURL(url).catch(() => Alert.alert('Navegación', address));
  };

  return (
    <AmbientBackground variant="field">
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ConnectivityBanner onOpenOutbox={() => router.push('/employee/outbox')} />

          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <View style={styles.roleBadge}>
                <LinearGradient
                  colors={Colors.brandGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.roleDot}
                />
                <Text style={styles.roleBadgeText}>
                  {isAdminSession ? 'HOJA DE RUTA · ADMINISTRADOR' : 'HOJA DE RUTA DEL DÍA'}
                </Text>
              </View>
              <Text style={styles.title}>{currentUser?.name ?? 'Repartidor'}</Text>
              <Text style={styles.vehicleText}>
                {myVehicle ? `${myVehicle.model} · ${myVehicle.plates}` : 'Sin unidad asignada'}
              </Text>
            </View>
            <View style={styles.headerActions}>
              {isAdminSession ? (
                <Pressable
                  onPress={() => router.replace('/admin')}
                  style={({ pressed }) => [styles.adminBackBtn, pressed && { opacity: 0.78 }]}
                  accessibilityRole="button"
                  accessibilityLabel="Volver al panel Administrador"
                >
                  <Icon name="shield" size={15} color={Colors.lilac} />
                  <Text style={styles.adminBackText}>Admin</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => {
                  void logout().then(() => router.replace('/login'));
                }}
                style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.72 }]}
                accessibilityRole="button"
                accessibilityLabel="Cerrar sesión"
              >
                <Icon name="logout" size={18} color={Colors.text} />
              </Pressable>
            </View>
          </View>

          {/* Field Glass Counters */}
          <View style={styles.countersRow}>
            <View style={styles.counterFlex}>
              <GlassSurface variant="regular" borderRadius={Radii.lg} contentStyle={styles.counterCard}>
                <Text style={[styles.counterNum, { color: Colors.sky }]}>
                  {deliveriesCount}
                </Text>
                <Text style={styles.counterLabel}>Entregas</Text>
              </GlassSurface>
            </View>
            <View style={styles.counterFlex}>
              <GlassSurface variant="regular" borderRadius={Radii.lg} contentStyle={styles.counterCard}>
                <Text style={[styles.counterNum, { color: Colors.coralWarm }]}>
                  {pickupsCount}
                </Text>
                <Text style={styles.counterLabel}>Recolecciones</Text>
              </GlassSurface>
            </View>
            <Pressable onPress={() => router.push('/employee/outbox')} style={styles.counterFlex}>
              <GlassSurface
                variant="regular"
                borderRadius={Radii.lg}
                style={pendingOutbox > 0 ? { borderColor: Colors.coralBorder } : undefined}
                contentStyle={styles.counterCard}
              >
                <Text
                  style={[
                    styles.counterNum,
                    { color: pendingOutbox > 0 ? Colors.coralWarm : Colors.mint },
                  ]}
                >
                  {pendingOutbox}
                </Text>
                <Text style={styles.counterLabel}>Por enviar</Text>
              </GlassSurface>
            </Pressable>
          </View>

          {/* Vertical Route Cards */}
          <Text style={styles.sectionTitle}>Servicios asignados ({myRoutes.length})</Text>

          {myRoutes.length === 0 ? (
            <View style={{ gap: Spacing.md }}>
              <EmptyState
                icon="route"
                title={
                  isAdminSession ? 'Sin entregas asignadas a tu cuenta' : 'Sin servicios asignados'
                }
                message={
                  isAdminSession
                    ? 'Asigna un pedido confirmado a tu nombre desde el panel de Pedidos para ejecutar la entrega o recolección aquí.'
                    : 'Cuando el administrador asigne una entrega o recolección aparecerá aquí.'
                }
              />
              {isAdminSession ? (
                <Button
                  label="Ir a Pedidos para asignarme una ruta"
                  icon="orders"
                  variant="brand"
                  pill
                  size="lg"
                  fullWidth
                  onPress={() => router.replace('/admin')}
                />
              ) : null}
            </View>
          ) : (
            <View style={styles.routesList}>
              {myRoutes.map((route) => {
                const isPickup = route.taskType === 'pickup';
                const actionLabel =
                  route.status === 'assigned'
                    ? 'Iniciar carga en bodega'
                    : route.status === 'loading'
                      ? 'Continuar carga'
                      : route.status === 'in_route'
                        ? 'Registrar entrega'
                        : route.status === 'delivered'
                          ? 'Iniciar recolección'
                          : route.status === 'in_pickup'
                            ? 'Continuar recolección'
                            : 'Ver resumen del servicio';

                const actionVariant =
                  route.status === 'in_route'
                    ? 'success'
                    : route.status === 'delivered' || route.status === 'in_pickup'
                      ? 'warning'
                      : route.status === 'completed'
                        ? 'secondary'
                        : 'primary';

                return (
                  <Card
                    key={route.id}
                    highContrast
                    borderRadius={Radii.xl}
                    style={styles.routeCard}
                  >
                    {/* Top Schedule (Sky Blue) + Status Badge (Coral/Mint) */}
                    <View style={styles.routeTop}>
                      <View style={styles.schedulePill}>
                        <Icon name="clock" size={13} color={Colors.sky} />
                        <Text style={styles.schedulePillText}>
                          {route.scheduledTimeLabel} · {isPickup ? 'RECOLECCIÓN' : 'ENTREGA'}
                        </Text>
                      </View>
                      <FulfillmentStatusBadge status={route.status} large />
                    </View>

                    <View style={styles.titleRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.folio}>Pedido #{route.orderFolio}</Text>
                        <Text style={styles.customerName}>{route.customerName}</Text>
                      </View>

                      <View
                        style={[
                          styles.syncIndicatorPill,
                          {
                            backgroundColor:
                              route.pendingSyncCount > 0 || !isOnline
                                ? Colors.coralSoft
                                : Colors.mintSoft,
                            borderColor:
                              route.pendingSyncCount > 0 || !isOnline
                                ? Colors.coralBorder
                                : Colors.mintBorder,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.syncDot,
                            {
                              backgroundColor:
                                route.pendingSyncCount > 0 || !isOnline
                                  ? Colors.coralWarm
                                  : Colors.mint,
                            },
                          ]}
                        />
                        <Text
                          style={[
                            styles.syncIndicatorText,
                            {
                              color:
                                route.pendingSyncCount > 0 || !isOnline
                                  ? Colors.coralWarm
                                  : Colors.mint,
                            },
                          ]}
                        >
                          {route.pendingSyncCount > 0
                            ? `Cola local (${route.pendingSyncCount})`
                            : isOnline
                              ? 'Sincronizado'
                              : 'Cola local'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.addressBox}>
                      <Icon name="pin" size={19} color={Colors.sky} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.addressText}>{route.eventAddress}</Text>
                        <Text style={styles.zoneText}>{route.zoneName}</Text>
                      </View>
                    </View>

                    {route.notes ? (
                      <View style={styles.noteStrip}>
                        <Icon name="info" size={16} color={Colors.sky} />
                        <Text style={styles.noteText}>{route.notes}</Text>
                      </View>
                    ) : null}

                    <View style={styles.actionsWrap}>
                      <Button
                        label={actionLabel}
                        icon={
                          route.status === 'delivered' || route.status === 'completed'
                            ? 'checkCircle'
                            : 'checklist'
                        }
                        variant={actionVariant}
                        pill
                        size="lg"
                        fullWidth
                        onPress={() =>
                          router.push(`/employee/routes/${route.id}?orderId=${route.orderId}`)
                        }
                      />
                      <View style={styles.secondaryRow}>
                        <View style={{ flex: 1 }}>
                          <Button
                            label="Abrir mapa"
                            icon="directions"
                            variant="secondary"
                            pill
                            fullWidth
                            onPress={() =>
                              openMaps(route.lat, route.lng, route.eventAddress, route.mapsUrl)
                            }
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Button
                            label="Llamar"
                            icon="phone"
                            variant="secondary"
                            pill
                            fullWidth
                            onPress={() =>
                              Linking.openURL(`tel:${route.customerPhone}`).catch(() =>
                                Alert.alert('Teléfono', route.customerPhone)
                              )
                            }
                          />
                        </View>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}

          {/* Quick link to Outbox and Admin switch */}
          <Card>
            <Button
              label={`Ver cola offline (${pendingOutbox} pendientes)`}
              icon="sync"
              variant="secondary"
              pill
              fullWidth
              onPress={() => router.push('/employee/outbox')}
            />
            {isAdminSession ? (
              <Button
                label="Volver al panel Administrador"
                icon="shield"
                variant="primary"
                pill
                fullWidth
                onPress={() => router.replace('/admin')}
              />
            ) : null}
          </Card>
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
    paddingBottom: Spacing.xxxl,
    gap: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    marginBottom: 6,
  },
  roleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.lilac,
    letterSpacing: 0.7,
  },
  title: {
    ...Typography.pageTitle,
  },
  vehicleText: {
    ...Typography.caption,
    fontWeight: '600',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  adminBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  adminBackText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.lilac,
  },
  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countersRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  counterFlex: {
    flex: 1,
  },
  counterCard: {
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  counterNum: {
    ...Typography.numeric,
    fontSize: 24,
    fontWeight: '700',
  },
  counterLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  sectionTitle: {
    ...Typography.sectionTitle,
  },
  routesList: {
    gap: Spacing.lg,
  },
  routeCard: {
    gap: Spacing.md,
  },
  routeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  schedulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.skySoft,
    borderColor: Colors.skyBorder,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 5,
  },
  schedulePillText: {
    ...Typography.numeric,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.sky,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  folio: {
    ...Typography.numeric,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  customerName: {
    fontSize: 21,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
  },
  syncIndicatorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  syncDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  syncIndicatorText: {
    ...Typography.numeric,
    fontSize: 10,
    fontWeight: '700',
  },
  addressBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceSecondary,
    padding: Spacing.md + 2,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  addressText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    lineHeight: 21,
  },
  zoneText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  noteStrip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.skySoft,
    borderWidth: 1,
    borderColor: Colors.skyBorder,
    borderRadius: Radii.md,
    padding: Spacing.sm + 4,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: Colors.text,
  },
  actionsWrap: {
    gap: Spacing.sm + 2,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
});
