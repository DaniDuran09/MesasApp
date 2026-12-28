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
import { Badge, FulfillmentStatusBadge } from '@/components/StatusBadge';
import { Colors, Radii, Shadow, Spacing } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';

export default function EmployeeRouteSheetScreen() {
  const router = useRouter();
  const { currentUser, fulfillments, vehicles, outbox, logout, loginAsRole } = useApp();

  const myRoutes = fulfillments;
  const deliveriesCount = myRoutes.filter((f) => f.taskType === 'delivery').length;
  const pickupsCount = myRoutes.filter((f) => f.taskType === 'pickup').length;
  const pendingOutbox = outbox.filter((m) => m.status === 'pending' || m.status === 'failed').length;
  const myVehicle = vehicles[0];

  const openMaps = (lat: number, lng: number, address: string) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    Linking.openURL(url).catch(() => Alert.alert('Navegación', address));
  };

  return (
    <AmbientBackground variant="field">
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Floating glass network & outbox pill */}
        <ConnectivityBanner onOpenOutbox={() => router.push('/employee/outbox')} />

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <View style={styles.roleBadge}>
                <Icon name="truck" size={14} color={Colors.textInverse} />
                <Text style={styles.roleBadgeText}>HOJA DE RUTA</Text>
              </View>
              <Text style={styles.title}>{currentUser?.name ?? 'Repartidor'}</Text>
              <Text style={styles.vehicleText}>
                {myVehicle ? `${myVehicle.model} · ${myVehicle.plates}` : 'Unidad asignada'}
              </Text>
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
              <Icon name="logout" size={22} color={Colors.text} />
            </Pressable>
          </View>

          {/* Glass Field Counters */}
          <View style={styles.countersRow}>
            <View style={styles.counterFlex}>
              <GlassSurface borderRadius={Radii.lg} intensity={64} contentStyle={styles.counterCard}>
                <Text style={[styles.counterNum, { color: Colors.primaryDark }]}>
                  {deliveriesCount}
                </Text>
                <Text style={styles.counterLabel}>Entregas</Text>
              </GlassSurface>
            </View>
            <View style={styles.counterFlex}>
              <GlassSurface borderRadius={Radii.lg} intensity={64} contentStyle={styles.counterCard}>
                <Text style={[styles.counterNum, { color: Colors.warningDark }]}>
                  {pickupsCount}
                </Text>
                <Text style={styles.counterLabel}>Recolecciones</Text>
              </GlassSurface>
            </View>
            <Pressable onPress={() => router.push('/employee/outbox')} style={styles.counterFlex}>
              <GlassSurface
                borderRadius={Radii.lg}
                intensity={64}
                style={
                  pendingOutbox > 0
                    ? { borderColor: Colors.warningDark, borderWidth: 1.5 }
                    : undefined
                }
                contentStyle={styles.counterCard}
              >
                <Text
                  style={[
                    styles.counterNum,
                    { color: pendingOutbox > 0 ? Colors.warningDark : Colors.successDark },
                  ]}
                >
                  {pendingOutbox}
                </Text>
                <Text style={styles.counterLabel}>Por enviar</Text>
              </GlassSurface>
            </Pressable>
          </View>

          {/* Route Cards */}
          <Text style={styles.sectionTitle}>Servicios asignados hoy</Text>

          {myRoutes.length === 0 ? (
            <EmptyState
              icon="route"
              title="Sin servicios asignados"
              message="Cuando el administrador asigne una entrega o recolección aparecerá aquí."
            />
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
                        : route.status === 'in_pickup'
                          ? 'Continuar recolección'
                          : 'Ver resumen del servicio';

                const actionVariant =
                  route.status === 'in_route'
                    ? 'success'
                    : route.status === 'in_pickup'
                      ? 'warning'
                      : route.status === 'delivered' || route.status === 'completed'
                        ? 'secondary'
                        : 'primary';

                return (
                  <Card key={route.id} highContrast elevated style={styles.routeCard}>
                    <View style={styles.routeTop}>
                      <View style={styles.typeRow}>
                        <Badge
                          label={isPickup ? 'RECOLECCIÓN' : 'ENTREGA'}
                          bg={isPickup ? '#FEF3C7' : Colors.primarySoft}
                          text={isPickup ? '#92400E' : Colors.primaryDark}
                          border={isPickup ? Colors.warningDark : Colors.primary}
                          large
                        />
                        <Text style={styles.timeText}>{route.scheduledTimeLabel}</Text>
                      </View>
                      <FulfillmentStatusBadge status={route.status} large />
                    </View>

                    <View>
                      <Text style={styles.folio}>Pedido {route.orderFolio}</Text>
                      <Text style={styles.customerName}>{route.customerName}</Text>
                    </View>

                    <View style={styles.addressBox}>
                      <Icon name="pin" size={20} color={Colors.text} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.addressText}>{route.eventAddress}</Text>
                        <Text style={styles.zoneText}>{route.zoneName}</Text>
                      </View>
                    </View>

                    {route.notes ? (
                      <View style={styles.noteStrip}>
                        <Icon name="info" size={16} color={Colors.text} />
                        <Text style={styles.noteText}>{route.notes}</Text>
                      </View>
                    ) : null}

                    {route.pendingSyncCount > 0 ? (
                      <View style={styles.pendingStrip}>
                        <Icon name="cloudOff" size={16} color={Colors.warningDark} />
                        <Text style={styles.pendingText}>
                          {route.pendingSyncCount} cambio guardado offline pendiente por enviar
                        </Text>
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
                        size="lg"
                        fullWidth
                        onPress={() => router.push(`/employee/routes/${route.id}`)}
                      />
                      <View style={styles.secondaryRow}>
                        <View style={{ flex: 1 }}>
                          <Button
                            label="Abrir mapa"
                            icon="directions"
                            variant="secondary"
                            fullWidth
                            onPress={() => openMaps(route.lat, route.lng, route.eventAddress)}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Button
                            label="Llamar"
                            icon="phone"
                            variant="secondary"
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

          {/* Quick demo link to Outbox and Admin switch */}
          <Card>
            <Button
              label={`Ver cola offline (${pendingOutbox} pendientes)`}
              icon="sync"
              variant="secondary"
              fullWidth
              onPress={() => router.push('/employee/outbox')}
            />
            <Button
              label="Cambiar a vista Administrador (demo)"
              icon="shield"
              variant="ghost"
              fullWidth
              onPress={() => {
                loginAsRole('admin');
                router.replace('/admin');
              }}
            />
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
    gap: 6,
    backgroundColor: Colors.text,
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    marginBottom: 6,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: Colors.textInverse,
    letterSpacing: 0.7,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  vehicleText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  logoutBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.glassSurfaceStrong,
    borderWidth: 1.5,
    borderColor: Colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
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
    fontSize: 28,
    fontWeight: '900',
  },
  counterLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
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
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  timeText: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.text,
  },
  folio: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  customerName: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.text,
    marginTop: 2,
  },
  addressBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: 'rgba(226, 232, 240, 0.72)',
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  addressText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 20,
  },
  zoneText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  noteStrip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: 'rgba(240, 249, 255, 0.85)',
    borderWidth: 1,
    borderColor: Colors.infoBorder,
    borderRadius: Radii.md,
    padding: Spacing.sm + 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  pendingStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(255, 251, 235, 0.88)',
    borderWidth: 1.5,
    borderColor: Colors.warningDark,
    borderRadius: Radii.md,
    padding: Spacing.sm + 2,
  },
  pendingText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: Colors.warningDark,
  },
  actionsWrap: {
    gap: Spacing.sm,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
});
