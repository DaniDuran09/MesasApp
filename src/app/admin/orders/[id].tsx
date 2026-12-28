import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CountdownPill } from '@/components/CountdownPill';
import { Icon } from '@/components/Icon';
import { EmptyState, ModalSheet } from '@/components/ModalSheet';
import { Badge, OrderStatusBadge } from '@/components/StatusBadge';
import { Colors, formatMXN, Radii, Spacing } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';

function formatBlockWindow(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const topOffset = Platform.OS === 'ios' ? Spacing.md : insets.top + 56 + Spacing.md;
  const {
    orders,
    users,
    vehicles,
    confirmPreReservation,
    cancelOrder,
    resolveModification,
    assignOrderLogistics,
    closeOrder,
    resolveEscalation,
  } = useApp();

  const order = orders.find((o) => o.id === id);
  const employees = users.filter((u) => u.role === 'employee');

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id ?? '');
  const [selectedVehId, setSelectedVehId] = useState(vehicles[0]?.id ?? '');

  if (!order) {
    return (
      <AmbientBackground>
        <View style={styles.screen}>
          <EmptyState
            icon="orders"
            title="Pedido no encontrado"
            message="El pedido solicitado no existe en los datos de demostración."
          />
        </View>
      </AmbientBackground>
    );
  }

  const assignedDriver = users.find((u) => u.id === order.assignedEmployeeId);
  const assignedVehicle = vehicles.find((v) => v.id === order.assignedVehicleId);
  const mod = order.modificationRequest;
  const modDiff = mod ? mod.proposedTotal - mod.originalTotal : 0;
  const subtotal = order.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);

  const openInMaps = () => {
    const url = `https://www.google.com/maps/search/?api=1&query=${order.lat},${order.lng}`;
    Linking.openURL(url).catch(() =>
      Alert.alert('Ubicación', `Coordenadas: ${order.lat}, ${order.lng}`)
    );
  };

  return (
    <AmbientBackground>
      <View style={styles.screen}>
        <Stack.Screen options={{ title: `Pedido ${order.folio}` }} />
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[styles.content, { paddingTop: topOffset }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Top summary */}
          <Card elevated>
            <View style={styles.rowBetween}>
              <Text style={styles.folio}>{order.folio}</Text>
              <OrderStatusBadge status={order.status} />
            </View>
            <Text style={styles.customerName}>{order.customer.name}</Text>
            <View style={styles.metaRow}>
              <Icon name="phone" size={16} color={Colors.primaryDark} />
              <Text style={styles.metaText}>{order.customer.phone}</Text>
            </View>
            <View style={styles.metaRow}>
              <Icon name="calendar" size={16} color={Colors.primaryDark} />
              <Text style={styles.metaText}>
                {order.eventDateLabel} · {order.eventTimeLabel}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Icon name="clock" size={16} color={Colors.indigo} />
              <Text style={styles.metaText}>
                Bloqueo inventario: {formatBlockWindow(order.blockedFrom)} →{' '}
                {formatBlockWindow(order.blockedUntil)}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Icon name="pin" size={16} color={Colors.primaryDark} />
              <Text style={[styles.metaText, { flex: 1 }]}>{order.eventAddress}</Text>
            </View>
            {order.status === 'pre_reserved' && order.expiresAt ? (
              <CountdownPill expiresAt={order.expiresAt} />
            ) : null}
            {order.customer.notes ? (
              <View style={styles.noteBox}>
                <Text style={styles.noteLabel}>Nota del cliente</Text>
                <Text style={styles.noteText}>{order.customer.notes}</Text>
              </View>
            ) : null}
            <Button
              label="Abrir dirección en mapas"
              icon="directions"
              variant="secondary"
              size="sm"
              onPress={openInMaps}
              fullWidth
            />
          </Card>

          {/* Escalation warning */}
          {order.escalated && order.escalationNote ? (
            <Card style={styles.escalationCard}>
              <View style={styles.rowLeft}>
                <Icon name="warning" size={20} color={Colors.dangerDark} />
                <Text style={styles.escalationTitle}>Caso escalado a atención humana</Text>
              </View>
              <Text style={styles.escalationBody}>{order.escalationNote}</Text>
              <Button
                label="Marcar como atendido"
                icon="check"
                variant="secondary"
                size="sm"
                onPress={() => resolveEscalation(order.id)}
              />
            </Card>
          ) : null}

          {/* ACTION: Pre-reservation */}
          {order.status === 'pre_reserved' ? (
            <Card style={styles.actionCard}>
              <Text style={styles.sectionTitle}>Validación de anticipo</Text>
              <Text style={styles.helperText}>
                Verifica la transferencia o depósito bancario fuera de la app antes de confirmar el
                bloqueo en firme del inventario.
              </Text>
              <View style={styles.btnStack}>
                <Button
                  label="Confirmar pedido"
                  icon="checkCircle"
                  variant="success"
                  size="lg"
                  fullWidth
                  onPress={() => confirmPreReservation(order.id)}
                />
                <Button
                  label="Rechazar / Cancelar pre-reserva"
                  icon="cancel"
                  variant="danger"
                  fullWidth
                  onPress={() => cancelOrder(order.id)}
                />
              </View>
            </Card>
          ) : null}

          {/* ACTION: Modification comparison */}
          {mod ? (
            <Card style={styles.modCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Solicitud de modificación</Text>
                <Badge
                  label={
                    mod.status === 'pending'
                      ? 'Pendiente'
                      : mod.status === 'approved'
                        ? 'Aprobada'
                        : 'Rechazada'
                  }
                  bg={
                    mod.status === 'pending'
                      ? Colors.indigoSoft
                      : mod.status === 'approved'
                        ? Colors.successSoft
                        : Colors.dangerSoft
                  }
                  text={
                    mod.status === 'pending'
                      ? Colors.indigo
                      : mod.status === 'approved'
                        ? Colors.successDark
                        : Colors.dangerDark
                  }
                  border={Colors.border}
                />
              </View>
              <Text style={styles.helperText}>{mod.reason}</Text>

              <View style={styles.compareGrid}>
                <View style={styles.compareCol}>
                  <Text style={styles.compareHeader}>ORIGINAL</Text>
                  {mod.originalItems.map((item) => (
                    <Text key={item.id} style={styles.compareItem}>
                      {item.quantity} × {item.name}
                    </Text>
                  ))}
                  <Text style={styles.compareTotal}>{formatMXN(mod.originalTotal)}</Text>
                </View>
                <View style={[styles.compareCol, styles.compareColNew]}>
                  <Text style={[styles.compareHeader, { color: Colors.primaryDark }]}>
                    SOLICITADO
                  </Text>
                  {mod.proposedItems.map((item) => (
                    <Text key={item.id} style={[styles.compareItem, { fontWeight: '700' }]}>
                      {item.quantity} × {item.name}
                    </Text>
                  ))}
                  <Text style={[styles.compareTotal, { color: Colors.primaryDark }]}>
                    {formatMXN(mod.proposedTotal)}
                  </Text>
                </View>
              </View>

              <View style={styles.diffBanner}>
                <Text style={styles.diffLabel}>Diferencia económica</Text>
                <Text style={styles.diffValue}>
                  {modDiff >= 0 ? `+${formatMXN(modDiff)}` : formatMXN(modDiff)}
                </Text>
              </View>

              {mod.status === 'pending' ? (
                <View style={styles.rowBtns}>
                  <View style={{ flex: 1 }}>
                    <Button
                      label="Rechazar"
                      variant="secondary"
                      fullWidth
                      onPress={() => resolveModification(order.id, false)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      label="Aceptar cambio"
                      icon="check"
                      variant="primary"
                      fullWidth
                      onPress={() => resolveModification(order.id, true)}
                    />
                  </View>
                </View>
              ) : null}
            </Card>
          ) : null}

          {/* ACTION: Assign Logistics */}
          {order.status === 'confirmed' ? (
            <Card style={styles.actionCard}>
              <Text style={styles.sectionTitle}>Asignación logística</Text>
              <Text style={styles.helperText}>
                Asigna un repartidor y un vehículo para que el servicio aparezca en la hoja de ruta.
              </Text>
              <Button
                label="Asignar chofer y vehículo"
                icon="truck"
                size="lg"
                fullWidth
                onPress={() => setAssignModalOpen(true)}
              />
            </Card>
          ) : null}

          {/* Current assignment info */}
          {assignedDriver || assignedVehicle ? (
            <Card>
              <Text style={styles.sectionTitle}>Despacho asignado</Text>
              <View style={styles.metaRow}>
                <Icon name="user" size={16} color={Colors.indigo} />
                <Text style={styles.metaText}>
                  Chofer: <Text style={{ fontWeight: '800' }}>{assignedDriver?.name ?? '—'}</Text>
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Icon name="truck" size={16} color={Colors.indigo} />
                <Text style={styles.metaText}>
                  Unidad:{' '}
                  <Text style={{ fontWeight: '800' }}>
                    {assignedVehicle ? `${assignedVehicle.model} (${assignedVehicle.plates})` : '—'}
                  </Text>
                </Text>
              </View>
            </Card>
          ) : null}

          {/* Evidences & Damage report */}
          {order.evidences.length > 0 || order.damageReports.length > 0 ? (
            <Card>
              <Text style={styles.sectionTitle}>Evidencias y mermas reportadas</Text>
              {order.damageReports.map((dr) => (
                <View key={dr.id} style={styles.damageItem}>
                  <View style={styles.rowBetween}>
                    <Badge
                      label={dr.kind === 'damaged' ? 'Dañado' : 'Faltante'}
                      bg={dr.kind === 'damaged' ? Colors.warningSoft : Colors.dangerSoft}
                      text={dr.kind === 'damaged' ? Colors.warningDark : Colors.dangerDark}
                      border={dr.kind === 'damaged' ? Colors.warningBorder : Colors.dangerBorder}
                    />
                    <Text style={styles.damageQty}>{dr.quantity} pzas</Text>
                  </View>
                  <Text style={styles.damageName}>{dr.productName}</Text>
                  <Text style={styles.helperText}>{dr.notes}</Text>
                  {dr.hasPhoto ? (
                    <View style={styles.photoPreview}>
                      <Icon name="camera" size={20} color={Colors.primaryDark} />
                      <Text style={styles.photoText}>
                        Foto de evidencia disponible (Presigned URL simulada · 30 min)
                      </Text>
                    </View>
                  ) : null}
                </View>
              ))}

              {order.evidences
                .filter((e) => e.type !== 'damage')
                .map((ev) => (
                  <View key={ev.id} style={styles.photoPreview}>
                    <Icon name="checkCircle" size={18} color={Colors.successDark} />
                    <Text style={styles.photoText}>
                      {ev.label} {ev.notes ? `· ${ev.notes}` : ''}
                    </Text>
                  </View>
                ))}

              {order.status === 'in_pickup' ? (
                <Button
                  label="Aprobar reporte y cerrar pedido"
                  icon="checkCircle"
                  variant="success"
                  size="lg"
                  fullWidth
                  onPress={() => closeOrder(order.id)}
                />
              ) : null}
            </Card>
          ) : null}

          {/* Economic Breakdown */}
          <Card>
            <Text style={styles.sectionTitle}>Desglose del pedido</Text>
            {order.items.map((item) => (
              <View key={item.id} style={styles.lineRow}>
                <Text style={styles.lineLabel}>
                  {item.quantity} × {item.name}
                </Text>
                <Text style={styles.lineValue}>{formatMXN(item.quantity * item.unitPrice)}</Text>
              </View>
            ))}
            <View style={styles.divider} />
            <View style={styles.lineRow}>
              <Text style={styles.lineSub}>Subtotal mobiliario (1 jornada 24h)</Text>
              <Text style={styles.lineSubVal}>{formatMXN(subtotal)}</Text>
            </View>
            <View style={styles.lineRow}>
              <Text style={styles.lineSub}>Flete ({order.zoneName})</Text>
              <Text style={styles.lineSubVal}>{formatMXN(order.shippingFee)}</Text>
            </View>
            {order.surcharges > 0 ? (
              <View style={styles.lineRow}>
                <Text style={styles.lineSub}>
                  Recargos {order.surchargeNotes ? `(${order.surchargeNotes})` : ''}
                </Text>
                <Text style={styles.lineSubVal}>{formatMXN(order.surcharges)}</Text>
              </View>
            ) : null}
            <View style={styles.divider} />
            <View style={styles.lineRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalVal}>{formatMXN(order.totalAmount)}</Text>
            </View>
            <View style={styles.lineRow}>
              <Text style={styles.lineSub}>Anticipo validado</Text>
              <Text style={[styles.lineSubVal, { color: Colors.successDark }]}>
                {formatMXN(order.depositPaid)}
              </Text>
            </View>
            <View style={styles.lineRow}>
              <Text style={[styles.lineSub, { fontWeight: '800', color: Colors.text }]}>
                Saldo pendiente
              </Text>
              <Text
                style={[
                  styles.totalVal,
                  {
                    color: order.balanceDue > 0 ? Colors.warningDark : Colors.successDark,
                    fontSize: 16,
                  },
                ]}
              >
                {formatMXN(order.balanceDue)}
              </Text>
            </View>
          </Card>

          {/* Admin cancellation allowed on confirmed / assigned per PDF state machine Sec. 6.2 */}
          {order.status === 'confirmed' || order.status === 'assigned' ? (
            <Button
              label="Cancelar pedido"
              icon="cancel"
              variant="danger"
              fullWidth
              onPress={() => cancelOrder(order.id)}
            />
          ) : null}
        </ScrollView>

        {/* Assign Modal */}
        <ModalSheet
          visible={assignModalOpen}
          title="Asignar ruta"
          subtitle={`Pedido ${order.folio} · Selecciona repartidor y vehículo`}
          onClose={() => setAssignModalOpen(false)}
        >
          <Text style={styles.pickerLabel}>Repartidor</Text>
          <View style={{ gap: Spacing.sm }}>
            {employees.map((emp) => {
              const active = selectedEmpId === emp.id;
              return (
                <Pressable
                  key={emp.id}
                  onPress={() => setSelectedEmpId(emp.id)}
                  style={[styles.pickerItem, active && styles.pickerItemActive]}
                >
                  <Icon
                    name={active ? 'checkCircle' : 'user'}
                    size={20}
                    color={active ? Colors.primary : Colors.textMuted}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerTitle}>{emp.name}</Text>
                    <Text style={styles.pickerSub}>{emp.phone}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.pickerLabel, { marginTop: Spacing.sm }]}>Vehículo</Text>
          <View style={{ gap: Spacing.sm }}>
            {vehicles.map((veh) => {
              const active = selectedVehId === veh.id;
              return (
                <Pressable
                  key={veh.id}
                  onPress={() => setSelectedVehId(veh.id)}
                  style={[styles.pickerItem, active && styles.pickerItemActive]}
                >
                  <Icon
                    name={active ? 'checkCircle' : 'truck'}
                    size={20}
                    color={active ? Colors.primary : Colors.textMuted}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerTitle}>{veh.model}</Text>
                    <Text style={styles.pickerSub}>
                      {veh.plates} · {veh.capacityLabel}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Button
            label="Confirmar asignación"
            icon="check"
            size="lg"
            fullWidth
            onPress={() => {
              assignOrderLogistics(order.id, selectedEmpId, selectedVehId);
              setAssignModalOpen(false);
            }}
            style={{ marginTop: Spacing.md }}
          />
        </ModalSheet>
      </View>
    </AmbientBackground>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingTop: 78,
    paddingBottom: Spacing.xxxl * 1.3,
    gap: Spacing.md,
  },
  actionCard: {
    borderColor: Colors.primaryBorder,
    borderWidth: 1.5,
  },
  modCard: {
    borderColor: '#C7D2FE',
    borderWidth: 1.5,
  },
  escalationCard: {
    borderColor: Colors.dangerBorder,
    borderWidth: 1.5,
  },
  escalationTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.dangerDark,
  },
  escalationBody: {
    fontSize: 13,
    color: Colors.text,
    lineHeight: 19,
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
    gap: Spacing.sm,
  },
  folio: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.text,
  },
  customerName: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  metaText: {
    fontSize: 14,
    color: Colors.textSecondary,
    flex: 1,
  },
  noteBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  noteLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  noteText: {
    fontSize: 13,
    color: Colors.text,
    lineHeight: 19,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  helperText: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  btnStack: {
    gap: Spacing.sm,
  },
  compareGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  compareCol: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    gap: 4,
  },
  compareColNew: {
    backgroundColor: 'rgba(239, 246, 255, 0.78)',
    borderColor: Colors.primaryBorder,
  },
  compareHeader: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  compareItem: {
    fontSize: 12,
    color: Colors.text,
  },
  compareTotal: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.text,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.25)',
  },
  diffBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(238, 242, 255, 0.85)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.md,
  },
  diffLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.indigo,
  },
  diffValue: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.indigo,
  },
  rowBtns: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  damageItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    gap: 4,
  },
  damageQty: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  damageName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 2,
  },
  photoPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(239, 246, 255, 0.85)',
    borderRadius: Radii.sm + 2,
    padding: Spacing.sm + 2,
    marginTop: 4,
  },
  photoText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
    flex: 1,
  },
  lineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
  },
  lineLabel: {
    fontSize: 14,
    color: Colors.text,
    flex: 1,
  },
  lineValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  lineSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  lineSubVal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(148, 163, 184, 0.25)',
    marginVertical: 2,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.text,
  },
  totalVal: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
  },
  pickerLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  pickerItemActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(239, 246, 255, 0.9)',
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  pickerSub: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
});
