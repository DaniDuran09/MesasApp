import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/StatusBadge';
import { Colors, formatMXN, Radii, Spacing } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';

export default function AdminLogisticsScreen() {
  const router = useRouter();
  const { users, vehicles, shippingZones, fulfillments, toggleVehicleStatus, logout, loginAsRole } =
    useApp();
  const employees = users.filter((u) => u.role === 'employee');

  return (
    <AmbientBackground>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.title}>Logística y flotilla</Text>
            <Text style={styles.subtitle}>Vehículos, repartidores y zonas de flete</Text>
          </View>

          {/* Vehicles */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Flotilla ({vehicles.length})</Text>
            {vehicles.map((vehicle) => {
              const driver = employees.find((e) => e.id === vehicle.defaultEmployeeId);
              const statusMeta =
                vehicle.status === 'disponible'
                  ? { label: 'Disponible', bg: Colors.successSoft, text: Colors.successDark, border: Colors.successBorder }
                  : vehicle.status === 'en_ruta'
                    ? { label: 'En ruta', bg: Colors.primarySoft, text: Colors.primaryDark, border: Colors.primaryBorder }
                    : { label: 'Mantenimiento', bg: Colors.warningSoft, text: Colors.warningDark, border: Colors.warningBorder };

              return (
                <Card
                  key={vehicle.id}
                  onPress={() => toggleVehicleStatus(vehicle.id)}
                >
                  <View style={styles.rowBetween}>
                    <View style={styles.rowLeft}>
                      <View style={styles.iconBox}>
                        <Icon name="truck" size={22} color={Colors.primaryDark} />
                      </View>
                      <View style={styles.flexText}>
                        <Text style={styles.itemTitle} numberOfLines={2}>
                          {vehicle.model}
                        </Text>
                        <Text style={styles.itemSub}>Placas: {vehicle.plates}</Text>
                      </View>
                    </View>
                    <Badge {...statusMeta} style={styles.badgeNoShrink} />
                  </View>
                  <View style={styles.infoStrip}>
                    <Text style={styles.infoText}>Capacidad: {vehicle.capacityLabel}</Text>
                    <Text style={styles.infoText}>
                      Chofer habitual: {driver ? driver.name : 'Sin asignar'}
                    </Text>
                    <Text style={styles.tapHint}>Toca la tarjeta para cambiar estado (demo)</Text>
                  </View>
                </Card>
              );
            })}
          </View>

          {/* Employees */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Repartidores ({employees.length})</Text>
            {employees.map((emp) => {
              const assignedCount = fulfillments.filter((f) => f.employeeId === emp.id).length;
              return (
                <Card key={emp.id}>
                  <View style={styles.rowBetween}>
                    <View style={styles.rowLeft}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{emp.avatarInitials}</Text>
                      </View>
                      <View style={styles.flexText}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                          {emp.name}
                        </Text>
                        <Text style={styles.itemSub}>{emp.phone}</Text>
                      </View>
                    </View>
                    <Badge
                      label={`${assignedCount} ruta${assignedCount === 1 ? '' : 's'} hoy`}
                      bg={Colors.indigoSoft}
                      text={Colors.indigo}
                      border="#C7D2FE"
                      style={styles.badgeNoShrink}
                    />
                  </View>
                </Card>
              );
            })}
          </View>

          {/* Shipping Zones */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Zonas de flete ({shippingZones.length})</Text>
            {shippingZones.map((zone) => (
              <Card key={zone.id}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{zone.name}</Text>
                    <Text style={styles.itemSub}>CP: {zone.postalCodes.join(', ')}</Text>
                  </View>
                  <Text style={styles.feeText}>{formatMXN(zone.baseFee)}</Text>
                </View>
                <View style={styles.charges}>
                  {zone.extraCharges.map((ch) => (
                    <View key={ch.label} style={styles.chargeRow}>
                      <Text style={styles.chargeLabel}>{ch.label}</Text>
                      <Text style={styles.chargeAmt}>+{formatMXN(ch.amount)}</Text>
                    </View>
                  ))}
                </View>
              </Card>
            ))}
          </View>

          {/* Demo session switcher */}
          <Card elevated>
            <Text style={styles.itemTitle}>Prueba rápida de roles</Text>
            <Text style={styles.itemSub}>
              Alterna al módulo de empleado o vuelve a la pantalla de inicio de sesión.
            </Text>
            <View style={styles.sessionBtns}>
              <Button
                label="Ver modo Empleado"
                icon="truck"
                variant="secondary"
                fullWidth
                onPress={() => {
                  loginAsRole('employee');
                  router.replace('/employee');
                }}
              />
              <Button
                label="Cerrar sesión"
                icon="logout"
                variant="danger"
                fullWidth
                onPress={() => {
                  logout();
                  router.replace('/login');
                }}
              />
            </View>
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
    paddingBottom: 112,
    gap: Spacing.xl,
  },
  header: {
    gap: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
    minWidth: 0,
  },
  flexText: {
    flex: 1,
    minWidth: 0,
  },
  badgeNoShrink: {
    flexShrink: 0,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(239, 246, 255, 0.85)',
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.textInverse,
    fontSize: 14,
    fontWeight: '800',
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  itemSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  infoStrip: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: 3,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  infoText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  tapHint: {
    fontSize: 11,
    color: Colors.primaryDark,
    fontWeight: '700',
    marginTop: 2,
  },
  feeText: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  charges: {
    gap: 6,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.22)',
  },
  chargeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  chargeLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  chargeAmt: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  sessionBtns: {
    gap: Spacing.sm,
    marginTop: 4,
  },
});
