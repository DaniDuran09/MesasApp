import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CountdownPill } from '@/components/CountdownPill';
import { DateTimePickerField } from '@/components/DateTimePickerField';
import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { EmptyState, ModalSheet } from '@/components/ModalSheet';
import { Badge, OrderStatusBadge } from '@/components/StatusBadge';
import { WarmInput } from '@/components/WarmInput';
import { WarmSwitch } from '@/components/WarmSwitch';
import { Colors, formatMXN, Radii, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';
import type { UIEvidenceItem } from '@/services/mappers';
import {
  ApiClientError,
  type CloseOrderDamageInput,
  type LocationSource,
  type SendOrderConfirmationResponse,
} from '@/types/api';

const LOCATION_SOURCE_META: Record<
  LocationSource,
  { label: string; bg: string; text: string; border: string }
> = {
  whatsapp_location: {
    label: 'Ubicación WhatsApp',
    bg: Colors.mintSoft,
    text: Colors.mint,
    border: Colors.mintBorder,
  },
  maps_link: {
    label: 'Link Google Maps',
    bg: Colors.skySoft,
    text: Colors.sky,
    border: Colors.skyBorder,
  },
  pin_manual: {
    label: 'Pin manual',
    bg: Colors.primarySoft,
    text: Colors.lilac,
    border: Colors.primaryBorder,
  },
  text_only: {
    label: 'Solo texto',
    bg: Colors.surfaceSecondary,
    text: Colors.textSecondary,
    border: Colors.borderStrong,
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function AdminOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const {
    currentUser,
    orders,
    users,
    vehicles,
    fulfillments,
    refreshOrderById,
    confirmPreReservation,
    cancelOrder,
    resolveModification,
    assignOrderLogistics,
    closeOrder,
    updateOrderLocation,
    sendOrderConfirmation,
    createVehicle,
    anonymizeCustomer,
    getEvidenceDownloadUrl,
    resolveEscalation,
  } = useApp();

  const order = orders.find((o) => o.id === id);
  const employees = users.filter((u) => u.active && u.role === 'employee');
  const assignableDrivers = (() => {
    const activeUsers = users.filter((u) => u.active);
    const list =
      currentUser && !activeUsers.some((u) => u.id === currentUser.id)
        ? [currentUser, ...activeUsers]
        : activeUsers;
    return [...list].sort((a, b) => {
      if (a.id === currentUser?.id) return -1;
      if (b.id === currentUser?.id) return 1;
      if (a.role === 'employee' && b.role !== 'employee') return -1;
      if (a.role !== 'employee' && b.role === 'employee') return 1;
      return a.name.localeCompare(b.name);
    });
  })();

  const evidenceScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [evidenceScrollX, setEvidenceScrollX] = useState(0);

  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState(
    order?.assignedEmployeeId ?? assignableDrivers[0]?.id ?? ''
  );
  const [selectedVehId, setSelectedVehId] = useState(
    order?.assignedVehicleId ?? vehicles[0]?.id ?? ''
  );
  const [quickVehOpen, setQuickVehOpen] = useState(false);
  const [quickVehModel, setQuickVehModel] = useState('');
  const [quickVehPlates, setQuickVehPlates] = useState('');
  const [savingQuickVeh, setSavingQuickVeh] = useState(false);
  const [quickVehError, setQuickVehError] = useState<string | null>(null);
  const [scheduledAtDate, setScheduledAtDate] = useState<Date>(() =>
    order?.eventStart ? new Date(order.eventStart) : new Date()
  );

  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closeDamages, setCloseDamages] = useState<CloseOrderDamageInput[]>([]);
  const [closeNotes, setCloseNotes] = useState('');

  const [arcoModalOpen, setArcoModalOpen] = useState(false);

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [locAddress, setLocAddress] = useState('');
  const [locMapsUrl, setLocMapsUrl] = useState('');
  const [locNotes, setLocNotes] = useState('');
  const [locConfirmed, setLocConfirmed] = useState(false);
  const [locSaving, setLocSaving] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  const [sendingConfirmation, setSendingConfirmation] = useState(false);
  const [confirmationFeedback, setConfirmationFeedback] =
    useState<SendOrderConfirmationResponse | null>(null);

  const [previewEvidence, setPreviewEvidence] = useState<UIEvidenceItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  if (!order) {
    return (
      <AmbientBackground>
        <SafeAreaView style={styles.screen} edges={['top']}>
          <EmptyState
            icon="orders"
            title="Pedido no encontrado"
            message="El pedido seleccionado ya no está disponible."
          />
          <View style={{ paddingHorizontal: Spacing.lg }}>
            <Button label="Volver" pill onPress={() => router.back()} variant="secondary" />
          </View>
        </SafeAreaView>
      </AmbientBackground>
    );
  }

  const assignedDriver = assignableDrivers.find((u) => u.id === order.assignedEmployeeId);
  const assignedVehicle = vehicles.find((v) => v.id === order.assignedVehicleId);
  const orderFulfillment = fulfillments.find((f) => f.orderId === order.id);
  const isAssignedToMe = Boolean(currentUser && order.assignedEmployeeId === currentUser.id);
  const canExecuteDelivery =
    Boolean(orderFulfillment) &&
    orderFulfillment?.status !== 'completed' &&
    ['assigned', 'loading', 'in_route', 'delivered', 'in_pickup'].includes(order.status);
  const totalPieces = order.items.reduce((sum, item) => sum + item.quantity, 0);

  const handleRefreshOrder = async () => {
    setRefreshing(true);
    setActionError(null);
    try {
      await refreshOrderById(order.id);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'No se pudo actualizar.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleRunAction = async (fn: () => Promise<void>) => {
    setActionLoading(true);
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? `${err.message} (${err.code})` : 'Operación fallida.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const openAssignModal = () => {
    setSelectedEmpId(order.assignedEmployeeId ?? assignableDrivers[0]?.id ?? '');
    setSelectedVehId(order.assignedVehicleId ?? vehicles[0]?.id ?? '');
    const parsed = new Date(order.eventStart);
    setScheduledAtDate(Number.isNaN(parsed.getTime()) ? new Date() : parsed);
    setQuickVehOpen(vehicles.length === 0);
    setQuickVehError(null);
    setActionError(null);
    setAssignModalOpen(true);
  };

  const handleQuickCreateVehicle = async () => {
    if (!quickVehModel.trim() || !quickVehPlates.trim()) {
      setQuickVehError('Ingresa modelo y placas del vehículo.');
      return;
    }
    setSavingQuickVeh(true);
    setQuickVehError(null);
    try {
      await createVehicle({
        model: quickVehModel.trim(),
        plates: quickVehPlates.trim().toUpperCase(),
        defaultDriverId: selectedEmpId || undefined,
      });
      setQuickVehModel('');
      setQuickVehPlates('');
      setQuickVehOpen(false);
    } catch (err) {
      setQuickVehError(
        err instanceof ApiClientError ? err.message : 'No se pudo registrar el vehículo.'
      );
    } finally {
      setSavingQuickVeh(false);
    }
  };

  const openCloseModal = () => {
    const initialDamages: CloseOrderDamageInput[] = order.damageReports.map((dr) => ({
      productId: dr.productId,
      type: dr.kind === 'damaged' ? 'broken' : 'lost',
      quantity: dr.quantity,
      notes: dr.notes,
    }));
    setCloseDamages(initialDamages);
    setCloseNotes('');
    setActionError(null);
    setCloseModalOpen(true);
  };

  const handleOpenEvidence = async (ev: UIEvidenceItem) => {
    setPreviewEvidence(ev);
    setPreviewUrl(null);
    setLoadingPreview(true);
    try {
      if (ev.fileKey && !ev.fileKey.startsWith('local://')) {
        const url = await getEvidenceDownloadUrl(ev.fileKey);
        setPreviewUrl(url);
      } else {
        setPreviewUrl(ev.previewUrl ?? null);
      }
    } catch {
      setPreviewUrl(null);
    } finally {
      setLoadingPreview(false);
    }
  };

  const scrollEvidenceBy = (delta: number) => {
    const next = Math.max(0, evidenceScrollX + delta);
    evidenceScrollRef.current?.scrollTo({ x: next, animated: true });
    setEvidenceScrollX(next);
  };

  const canAssign = order.status === 'confirmed' || order.status === 'assigned';
  const canEditLocation = ['pre_reserved', 'confirmed', 'assigned'].includes(order.status);
  const locationSourceMeta = LOCATION_SOURCE_META[order.locationSource] ?? LOCATION_SOURCE_META.text_only;

  const openGoogleMaps = () => {
    const url =
      order.mapsUrl?.trim() ||
      `https://www.google.com/maps/search/?api=1&query=${order.lat},${order.lng}`;
    Linking.openURL(url).catch(() => Alert.alert('Dirección', order.eventAddress));
  };

  const openLocationModal = () => {
    setLocAddress(order.eventAddress);
    setLocMapsUrl(order.mapsUrl ?? '');
    setLocNotes(order.customer.notes ?? '');
    setLocConfirmed(order.locationConfirmed);
    setLocError(null);
    setLocationModalOpen(true);
  };

  const handleSaveLocation = async () => {
    if (!locAddress.trim()) {
      setLocError('La dirección del evento es obligatoria.');
      return;
    }
    setLocSaving(true);
    setLocError(null);
    try {
      const cleanMapsUrl = locMapsUrl.trim() || null;
      const nextSource: LocationSource = cleanMapsUrl
        ? 'maps_link'
        : order.locationSource === 'whatsapp_location' || order.locationSource === 'pin_manual'
          ? order.locationSource
          : 'text_only';
      await updateOrderLocation(order.id, {
        eventAddress: locAddress.trim(),
        mapsUrl: cleanMapsUrl,
        deliveryNotes: locNotes.trim() || null,
        locationConfirmed: locConfirmed,
        locationSource: nextSource,
      });
      setLocationModalOpen(false);
    } catch (err) {
      setLocError(
        err instanceof ApiClientError ? `${err.message} (${err.code})` : 'No se pudo guardar la ubicación.'
      );
    } finally {
      setLocSaving(false);
    }
  };

  const handleSendWhatsAppConfirmation = async () => {
    setSendingConfirmation(true);
    setActionError(null);
    try {
      const res = await sendOrderConfirmation(order.id);
      setConfirmationFeedback(res);
    } catch (err) {
      setActionError(
        err instanceof ApiClientError
          ? `${err.message} (${err.code})`
          : 'No se pudo enviar la confirmación por WhatsApp.'
      );
    } finally {
      setSendingConfirmation(false);
    }
  };
  const headerActionLabel = canAssign
    ? 'Asignar'
    : order.status === 'in_pickup'
      ? 'Cerrar'
      : refreshing
        ? '...'
        : 'Sincronizar';

  const handleHeaderAction = () => {
    if (canAssign) {
      openAssignModal();
      return;
    }
    if (order.status === 'in_pickup') {
      openCloseModal();
      return;
    }
    void handleRefreshOrder();
  };

  return (
    <AmbientBackground>
      <View style={styles.screen}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Reference Light Header (#F2F2F2) */}
          <SafeAreaView edges={['top']} style={styles.lightHeader}>
            <View style={styles.lightHeaderBar}>
              <Pressable
                onPress={() => router.back()}
                style={({ pressed }) => [styles.darkCircleBtn, pressed && { opacity: 0.78 }]}
                accessibilityRole="button"
                accessibilityLabel="Volver"
              >
                <Icon name="back" size={18} color="#FFFFFF" />
              </Pressable>

              <View style={styles.lightHeaderCenter}>
                <Text style={styles.lightHeaderFolio} numberOfLines={1}>
                  #{order.folio}
                </Text>
                <Text style={styles.lightHeaderSub} numberOfLines={1}>
                  {order.eventDateLabel} · {order.zoneName}
                </Text>
              </View>

              <Pressable
                onPress={handleHeaderAction}
                disabled={refreshing}
                style={({ pressed }) => [styles.darkPillBtn, pressed && { opacity: 0.82 }]}
                accessibilityRole="button"
                accessibilityLabel={headerActionLabel}
              >
                <Text style={styles.darkPillText}>{headerActionLabel}</Text>
              </Pressable>
            </View>
          </SafeAreaView>

          <View style={styles.bodyWrap}>
            {actionError ? (
              <Card style={{ borderColor: Colors.dangerBorder, backgroundColor: Colors.dangerSoft }}>
                <Text style={[styles.escalationTitle, { color: Colors.dangerDark }]}>
                  {actionError}
                </Text>
              </Card>
            ) : null}

            {/* Overlapping Dark Glassmorphism Detail Card */}
            <GlassSurface
              variant="dark"
              borderRadius={Radii.xl}
              style={styles.heroCardOverlap}
              contentStyle={styles.heroCardContent}
            >
              <View style={styles.heroTop}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.customerName}>{order.customer.name}</Text>
                  <Text style={styles.addressText}>{order.eventAddress}</Text>
                </View>

                <View style={styles.quickCircles}>
                  <Pressable
                    onPress={handleRefreshOrder}
                    disabled={refreshing}
                    style={({ pressed }) => [styles.quickCircleBtn, pressed && { opacity: 0.76 }]}
                    accessibilityRole="button"
                    accessibilityLabel="Sincronizar pedido"
                  >
                    <Icon name="refresh" size={16} color={Colors.text} />
                  </Pressable>
                  <Pressable
                    onPress={openGoogleMaps}
                    style={({ pressed }) => [styles.quickCircleBtn, pressed && { opacity: 0.76 }]}
                    accessibilityRole="button"
                    accessibilityLabel="Abrir mapa"
                  >
                    <Icon name="directions" size={16} color={Colors.sky} />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      Linking.openURL(`tel:${order.customer.phone}`).catch(() =>
                        Alert.alert('Teléfono', order.customer.phone)
                      );
                    }}
                    style={({ pressed }) => [styles.quickCircleBtn, pressed && { opacity: 0.76 }]}
                    accessibilityRole="button"
                    accessibilityLabel="Llamar cliente"
                  >
                    <Icon name="phone" size={16} color={Colors.mint} />
                  </Pressable>
                  {!order.isAnonymized ? (
                    <Pressable
                      onPress={() => setArcoModalOpen(true)}
                      style={({ pressed }) => [styles.quickCircleBtn, pressed && { opacity: 0.76 }]}
                      accessibilityRole="button"
                      accessibilityLabel="Derechos ARCO"
                    >
                      <Icon name="shield" size={16} color={Colors.lilac} />
                    </Pressable>
                  ) : null}
                </View>
              </View>

              {/* 3 Main Metrics Row (Total, Saldo/Anticipo, Piezas) */}
              <View style={styles.metricsRow}>
                <View style={styles.metricBox}>
                  <Text style={styles.metricVal}>{formatMXN(order.totalAmount)}</Text>
                  <Text style={styles.metricLabel}>Total</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricBox}>
                  <Text
                    style={[
                      styles.metricVal,
                      { color: order.balanceDue > 0 ? Colors.coralWarm : Colors.mint },
                    ]}
                  >
                    {order.balanceDue > 0 ? formatMXN(order.balanceDue) : 'Liquidado'}
                  </Text>
                  <Text style={styles.metricLabel}>
                    {order.balanceDue > 0
                      ? `Anticipo ${formatMXN(order.depositPaid)}`
                      : 'Saldo pagado'}
                  </Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricBox}>
                  <Text style={styles.metricVal}>{totalPieces}</Text>
                  <Text style={styles.metricLabel}>Piezas</Text>
                </View>
              </View>

              {/* Status, Zone, Schedule & Assigned Pills */}
              <View style={styles.pillsRow}>
                <OrderStatusBadge status={order.status} large />
                {order.status === 'pre_reserved' && order.expiresAt ? (
                  <CountdownPill expiresAt={order.expiresAt} />
                ) : null}
                <Badge
                  label={`${order.eventDateLabel} · ${order.eventTimeLabel}`}
                  bg={Colors.skySoft}
                  text={Colors.sky}
                  border={Colors.skyBorder}
                  large
                />
                <Badge
                  label={`Zona ${order.zoneName}`}
                  bg={Colors.skySoft}
                  text={Colors.sky}
                  border={Colors.skyBorder}
                  large
                />
                {assignedDriver && assignedVehicle ? (
                  <Badge
                    label={`${assignedDriver.name}${isAssignedToMe ? ' (Tú)' : ''} · ${assignedVehicle.plates}`}
                    bg={Colors.mintSoft}
                    text={Colors.mint}
                    border={Colors.mintBorder}
                    large
                  />
                ) : null}
                {order.isAnonymized ? (
                  <Badge
                    label="Cliente anonimizado (ARCO)"
                    bg={Colors.surfaceSecondary}
                    text={Colors.textSecondary}
                    border={Colors.borderStrong}
                    large
                  />
                ) : null}
              </View>
            </GlassSurface>

            {/* Escalated Flag */}
            {order.escalated ? (
              <Card style={styles.escalationCard}>
                <View style={styles.rowLeft}>
                  <Icon name="warning" size={18} color={Colors.coralStrong} />
                  <Text style={styles.escalationTitle}>Caso escalado a atención humana</Text>
                </View>
                <Text style={styles.escalationBody}>{order.escalationNote}</Text>
                <Button
                  label="Marcar atención resuelta"
                  variant="secondary"
                  pill
                  size="sm"
                  onPress={() => resolveEscalation(order.id)}
                />
              </Card>
            ) : null}

            {/* PRE_RESERVED Actions */}
            {order.status === 'pre_reserved' ? (
              <Card style={styles.actionCard}>
                <Text style={styles.sectionTitle}>Validación de anticipo</Text>
                <Text style={styles.helperText}>
                  Si el cliente ya envió comprobante del anticipo, confirma el pedido para apartar
                  el inventario en firme.
                </Text>
                <View style={styles.btnStack}>
                  <Button
                    label="Confirmar pago y apartar"
                    icon="checkCircle"
                    variant="success"
                    pill
                    size="lg"
                    fullWidth
                    loading={actionLoading}
                    onPress={() => handleRunAction(() => confirmPreReservation(order.id))}
                  />
                  <Button
                    label="Cancelar pre-reserva"
                    icon="cancel"
                    variant="danger"
                    pill
                    fullWidth
                    disabled={actionLoading}
                    onPress={() => handleRunAction(() => cancelOrder(order.id))}
                  />
                </View>
              </Card>
            ) : null}

            {/* MODIFICATION REQUEST COMPARISON */}
            {order.modificationRequest ? (
              <Card style={styles.modCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>Modificación de pedido</Text>
                  <Badge
                    label={
                      order.modificationRequest.status === 'pending'
                        ? 'Pendiente'
                        : order.modificationRequest.status === 'approved'
                          ? 'Aprobada'
                          : 'Rechazada'
                    }
                    bg={
                      order.modificationRequest.status === 'approved'
                        ? Colors.mintSoft
                        : order.modificationRequest.status === 'rejected'
                          ? Colors.dangerSoft
                          : Colors.skySoft
                    }
                    text={
                      order.modificationRequest.status === 'approved'
                        ? Colors.mint
                        : order.modificationRequest.status === 'rejected'
                          ? Colors.dangerDark
                          : Colors.sky
                    }
                    border={Colors.border}
                  />
                </View>
                <Text style={styles.helperText}>{order.modificationRequest.reason}</Text>

                <View style={styles.compareGrid}>
                  <View style={styles.compareCol}>
                    <Text style={styles.compareHeader}>ACTUAL</Text>
                    {order.modificationRequest.originalItems.map((it) => (
                      <Text key={it.id} style={styles.compareItem}>
                        • {it.quantity}x {it.name}
                      </Text>
                    ))}
                    <Text style={styles.compareTotal}>
                      {formatMXN(order.modificationRequest.originalTotal)}
                    </Text>
                  </View>

                  <View style={[styles.compareCol, styles.compareColNew]}>
                    <Text style={[styles.compareHeader, { color: Colors.lilac }]}>
                      SOLICITADO
                    </Text>
                    {order.modificationRequest.proposedItems.map((it) => (
                      <Text key={it.id} style={styles.compareItem}>
                        • {it.quantity}x {it.name}
                      </Text>
                    ))}
                    <Text style={[styles.compareTotal, { color: Colors.lilac }]}>
                      {formatMXN(order.modificationRequest.proposedTotal)}
                    </Text>
                  </View>
                </View>

                <View style={styles.diffBanner}>
                  <Text style={styles.diffLabel}>Diferencia de tarifa</Text>
                  <Text style={styles.diffValue}>
                    +
                    {formatMXN(
                      order.modificationRequest.proposedTotal -
                        order.modificationRequest.originalTotal
                    )}
                  </Text>
                </View>

                {order.modificationRequest.status === 'pending' ? (
                  <View style={styles.rowBtns}>
                    <View style={{ flex: 1 }}>
                      <Button
                        label="Rechazar"
                        variant="danger"
                        pill
                        fullWidth
                        onPress={() => resolveModification(order.id, false)}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button
                        label="Aprobar cambio"
                        icon="check"
                        variant="brand"
                        pill
                        fullWidth
                        onPress={() => resolveModification(order.id, true)}
                      />
                    </View>
                  </View>
                ) : null}
              </Card>
            ) : null}

            {/* CONFIRMED / ASSIGNED */}
            {canAssign ? (
              <Card style={styles.actionCard}>
                <Text style={styles.sectionTitle}>Asignación de ruta y vehículo</Text>
                {assignedDriver && assignedVehicle ? (
                  <View style={styles.noteBox}>
                    <Text style={styles.noteLabel}>Asignado actualmente</Text>
                    <Text style={styles.noteText}>
                      Responsable: {assignedDriver.name}
                      {isAssignedToMe ? ' (Tú · Admin)' : ''} · Unidad: {assignedVehicle.model} (
                      {assignedVehicle.plates})
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.helperText}>
                    Asigna un repartidor o a ti mismo, junto con el vehículo y fecha/hora
                    programada para la entrega.
                  </Text>
                )}
                <Button
                  label={
                    order.status === 'assigned'
                      ? 'Reasignar ruta'
                      : employees.length === 0
                        ? 'Asignarme entrega y unidad'
                        : 'Asignar responsable y unidad'
                  }
                  icon="truck"
                  variant="brand"
                  pill
                  size="lg"
                  fullWidth
                  onPress={openAssignModal}
                />
              </Card>
            ) : null}

            {/* DIRECT FIELD EXECUTION FOR ADMIN */}
            {canExecuteDelivery && orderFulfillment ? (
              <Card
                style={[
                  styles.actionCard,
                  isAssignedToMe ? { borderColor: Colors.mintBorder } : undefined,
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>
                    {isAssignedToMe ? 'Tu entrega en campo' : 'Ejecución en campo (Admin)'}
                  </Text>
                  {isAssignedToMe ? (
                    <Badge
                      label="Asignado a ti"
                      bg={Colors.mintSoft}
                      text={Colors.mint}
                      border={Colors.mintBorder}
                    />
                  ) : null}
                </View>
                <Text style={styles.helperText}>
                  {isAssignedToMe
                    ? 'Abre la hoja de ruta para completar carga, entrega, fotos de evidencia, firma y recolección.'
                    : 'También puedes ejecutar o continuar directamente el checklist de entrega y recolección de este pedido.'}
                </Text>
                <Button
                  label={
                    order.status === 'assigned'
                      ? 'Iniciar entrega / carga'
                      : order.status === 'loading'
                        ? 'Continuar carga en bodega'
                        : order.status === 'in_route'
                          ? 'Registrar entrega en sitio'
                          : order.status === 'delivered'
                            ? 'Iniciar recolección'
                            : 'Continuar recolección'
                  }
                  icon="checklist"
                  variant={isAssignedToMe ? 'success' : 'secondary'}
                  pill
                  size="lg"
                  fullWidth
                  onPress={() =>
                    router.push(
                      `/employee/routes/${orderFulfillment.id}?orderId=${order.id}`
                    )
                  }
                />
              </Card>
            ) : null}

            {/* IN_PICKUP -> CLOSE */}
            {order.status === 'in_pickup' ? (
              <Card style={{ borderColor: Colors.coralBorder }}>
                <Text style={styles.sectionTitle}>Revisión de recolección y cierre</Text>
                <Text style={styles.helperText}>
                  Revisa los daños o faltantes reportados en campo antes de cerrar el pedido.
                </Text>

                {order.damageReports.map((dr) => (
                  <View key={dr.id} style={styles.damageItem}>
                    <View style={styles.rowBetween}>
                      <Badge
                        label={dr.kind === 'damaged' ? 'Dañado' : 'Faltante'}
                        bg={dr.kind === 'damaged' ? Colors.coralSoft : Colors.dangerSoft}
                        text={dr.kind === 'damaged' ? Colors.coralWarm : Colors.dangerDark}
                        border={
                          dr.kind === 'damaged' ? Colors.coralBorder : Colors.dangerBorder
                        }
                      />
                      <Text style={styles.damageQty}>{dr.quantity} pzas</Text>
                    </View>
                    <Text style={styles.damageName}>{dr.productName}</Text>
                    <Text style={styles.noteText}>{dr.notes}</Text>
                  </View>
                ))}

                <Button
                  label="Revisar mermas y cerrar pedido"
                  icon="checkCircle"
                  variant="success"
                  pill
                  size="lg"
                  fullWidth
                  onPress={openCloseModal}
                />
              </Card>
            ) : null}

            {/* Evidence Horizontal Rounded Thumbnails Carousel with <- -> Controls */}
            {order.evidences.length > 0 ? (
              <Card>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>
                    Evidencias fotográficas ({order.evidences.length})
                  </Text>
                  <View style={styles.carouselArrows}>
                    <Pressable
                      onPress={() => scrollEvidenceBy(-140)}
                      style={({ pressed }) => [styles.arrowCircle, pressed && { opacity: 0.72 }]}
                      accessibilityRole="button"
                      accessibilityLabel="Anterior evidencia"
                    >
                      <Icon name="arrowBack" size={14} color={Colors.text} />
                    </Pressable>
                    <Pressable
                      onPress={() => scrollEvidenceBy(140)}
                      style={({ pressed }) => [styles.arrowCircle, pressed && { opacity: 0.72 }]}
                      accessibilityRole="button"
                      accessibilityLabel="Siguiente evidencia"
                    >
                      <Icon name="arrowForward" size={14} color={Colors.text} />
                    </Pressable>
                  </View>
                </View>

                <ScrollView
                  ref={evidenceScrollRef}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  onScroll={(e) => setEvidenceScrollX(e.nativeEvent.contentOffset.x)}
                  scrollEventThrottle={32}
                  contentContainerStyle={styles.thumbRow}
                >
                  {order.evidences.map((ev) => {
                    const pillColor =
                      ev.type === 'damage'
                        ? Colors.coralWarm
                        : ev.type === 'pickup'
                          ? Colors.sky
                          : Colors.mint;

                    return (
                      <Pressable
                        key={ev.id}
                        onPress={() => handleOpenEvidence(ev)}
                        style={({ pressed }) => [styles.thumbCard, pressed && { opacity: 0.84 }]}
                      >
                        {ev.previewUrl ? (
                          <Image
                            source={{ uri: ev.previewUrl }}
                            style={styles.thumbImage}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.thumbFallback}>
                            <Icon name="camera" size={24} color={pillColor} />
                          </View>
                        )}
                        <View style={styles.thumbOverlay}>
                          <Text style={[styles.thumbTag, { color: pillColor }]} numberOfLines={1}>
                            {ev.type === 'damage'
                              ? 'MERMA'
                              : ev.type === 'pickup'
                                ? 'RECOLECCIÓN'
                                : 'ENTREGA'}
                          </Text>
                          <Text style={styles.thumbLabel} numberOfLines={2}>
                            {ev.label}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </Card>
            ) : null}

            {/* Recent Activity, Customer Notes & Damage Reports Feed */}
            {(order.customer.notes || order.damageReports.length > 0) ? (
              <Card>
                <Text style={styles.sectionTitle}>Actividad y notas recientes</Text>
                {order.customer.notes ? (
                  <View style={styles.activityRow}>
                    <View style={styles.activityAvatar}>
                      <Text style={styles.activityAvatarText}>
                        {getInitials(order.customer.name)}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.activityTitle}>Nota del cliente / entrega</Text>
                      <Text style={styles.activityBody}>{order.customer.notes}</Text>
                    </View>
                  </View>
                ) : null}
                {order.damageReports.map((dr) => (
                  <View key={`act-${dr.id}`} style={styles.activityRow}>
                    <View
                      style={[
                        styles.activityAvatar,
                        { backgroundColor: Colors.coralSoft, borderColor: Colors.coralBorder },
                      ]}
                    >
                      <Icon name="warning" size={16} color={Colors.coralWarm} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.activityTitle}>
                        {dr.kind === 'damaged' ? 'Daño' : 'Faltante'}: {dr.quantity}x{' '}
                        {dr.productName}
                      </Text>
                      <Text style={styles.activityBody}>{dr.notes}</Text>
                    </View>
                  </View>
                ))}
              </Card>
            ) : null}

            {/* Location Verification & WhatsApp Confirmation Card */}
            <Card
              style={{
                borderColor: order.locationConfirmed ? Colors.mintBorder : Colors.coralBorder,
              }}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Ubicación y confirmación</Text>
                <Badge
                  label={order.locationConfirmed ? 'Ubicación confirmada' : 'Sin confirmar'}
                  bg={order.locationConfirmed ? Colors.mintSoft : Colors.coralSoft}
                  text={order.locationConfirmed ? Colors.mint : Colors.coralWarm}
                  border={order.locationConfirmed ? Colors.mintBorder : Colors.coralBorder}
                />
              </View>

              <View style={styles.pillsRow}>
                <Badge {...locationSourceMeta} />
                {order.mapsUrl ? (
                  <Badge
                    label="Google Maps listo"
                    bg={Colors.mintSoft}
                    text={Colors.mint}
                    border={Colors.mintBorder}
                  />
                ) : null}
              </View>

              <Text style={styles.noteText}>{order.eventAddress}</Text>
              {order.mapsUrl ? (
                <Text style={styles.helperText} numberOfLines={1}>
                  {order.mapsUrl}
                </Text>
              ) : null}

              <View style={styles.btnStack}>
                <View style={styles.rowBtns}>
                  <View style={{ flex: 1 }}>
                    <Button
                      label="Abrir Maps"
                      icon="directions"
                      variant="secondary"
                      pill
                      fullWidth
                      onPress={openGoogleMaps}
                    />
                  </View>
                  {canEditLocation ? (
                    <View style={{ flex: 1 }}>
                      <Button
                        label="Editar / Confirmar"
                        icon="edit"
                        variant="primary"
                        pill
                        fullWidth
                        onPress={openLocationModal}
                      />
                    </View>
                  ) : null}
                </View>

                {canEditLocation ? (
                  <Button
                    label={
                      sendingConfirmation
                        ? 'Enviando por WhatsApp...'
                        : 'Enviar confirmación por WhatsApp'
                    }
                    icon="phone"
                    variant="brand"
                    pill
                    fullWidth
                    loading={sendingConfirmation}
                    disabled={sendingConfirmation}
                    onPress={() => void handleSendWhatsAppConfirmation()}
                  />
                ) : null}
              </View>

              {confirmationFeedback ? (
                <View style={styles.noteBox}>
                  <Text style={styles.noteLabel}>
                    Confirmación enviada ({confirmationFeedback.mode.toUpperCase()})
                  </Text>
                  <Text style={styles.noteText}>{confirmationFeedback.messagePreview}</Text>
                </View>
              ) : null}
            </Card>

            {/* Contracted Packages Section */}
            {order.packagesSnapshot.length > 0 ? (
              <Card style={{ borderColor: Colors.primaryBorder }}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>Paquetes contratados</Text>
                  <Badge
                    label={`${order.packagesSnapshot.length} paquete(s)`}
                    bg={Colors.primarySoft}
                    text={Colors.lilac}
                    border={Colors.primaryBorder}
                  />
                </View>
                {order.packagesSnapshot.map((pkg) => (
                  <View key={pkg.packageId} style={styles.noteBox}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.damageName}>
                        {pkg.quantity}x {pkg.packageName}
                      </Text>
                      <Text style={styles.lineValue}>{formatMXN(pkg.lineTotal)}</Text>
                    </View>
                    {pkg.items.map((pi) => (
                      <Text key={pi.productId} style={styles.helperText}>
                        • {pi.totalQuantity}x {pi.productName} ({pi.quantityPerPackage} por paquete)
                      </Text>
                    ))}
                  </View>
                ))}
              </Card>
            ) : null}

            {/* Items & Financial Breakdown */}
            <Card>
              <Text style={styles.sectionTitle}>
                {order.packagesSnapshot.length > 0
                  ? 'Desglose físico de mobiliario'
                  : 'Detalle del mobiliario'}
              </Text>
              {order.items.map((item) => (
                <View key={item.id} style={styles.lineRow}>
                  <Text style={styles.lineLabel}>
                    {item.quantity}x {item.name}
                  </Text>
                  <Text style={styles.lineValue}>
                    {formatMXN(item.quantity * item.unitPrice)}
                  </Text>
                </View>
              ))}

              <View style={styles.divider} />

              <View style={styles.lineRow}>
                <Text style={styles.lineSub}>Flete ({order.zoneName})</Text>
                <Text style={styles.lineSubVal}>{formatMXN(order.shippingFee)}</Text>
              </View>
              {order.surcharges > 0 ? (
                <View style={styles.lineRow}>
                  <Text style={styles.lineSub}>
                    Cargos extra {order.surchargeNotes ? `(${order.surchargeNotes})` : ''}
                  </Text>
                  <Text style={styles.lineSubVal}>{formatMXN(order.surcharges)}</Text>
                </View>
              ) : null}
              <View style={styles.lineRow}>
                <Text style={styles.totalLabel}>Total del pedido</Text>
                <Text style={styles.totalVal}>{formatMXN(order.totalAmount)}</Text>
              </View>
              <View style={styles.lineRow}>
                <Text style={styles.lineSub}>Saldo pendiente</Text>
                <Text
                  style={[
                    styles.totalVal,
                    {
                      color: order.balanceDue > 0 ? Colors.coralWarm : Colors.mint,
                      fontSize: 15,
                    },
                  ]}
                >
                  {formatMXN(order.balanceDue)}
                </Text>
              </View>
            </Card>

            {canAssign ? (
              <Button
                label="Cancelar pedido"
                icon="cancel"
                variant="danger"
                pill
                fullWidth
                disabled={actionLoading}
                onPress={() => handleRunAction(() => cancelOrder(order.id))}
              />
            ) : null}
          </View>
        </ScrollView>

        {/* Assign Modal */}
        <ModalSheet
          visible={assignModalOpen}
          title="Asignar ruta"
          subtitle={`Pedido ${order.folio} · Repartidor, vehículo y horario`}
          onClose={() => setAssignModalOpen(false)}
        >
          <DateTimePickerField
            label="Fecha y hora programada"
            modalTitle="Programar entrega"
            value={scheduledAtDate}
            onChange={setScheduledAtDate}
          />

          <Text style={styles.pickerLabel}>Responsable de entrega</Text>
          {employees.length === 0 ? (
            <Text style={styles.helperText}>
              No hay repartidores registrados. Puedes asignarte esta entrega a ti mismo.
            </Text>
          ) : null}
          <View style={{ gap: Spacing.sm }}>
            {assignableDrivers.map((driver) => {
              const active = selectedEmpId === driver.id;
              const isMe = driver.id === currentUser?.id;
              const isAdminDriver = driver.role === 'admin' || driver.apiRole === 'superadmin';
              return (
                <Pressable
                  key={driver.id}
                  onPress={() => setSelectedEmpId(driver.id)}
                  style={[styles.pickerItem, active && styles.pickerItemActive]}
                >
                  <Icon
                    name={active ? 'checkCircle' : isAdminDriver ? 'shield' : 'user'}
                    size={18}
                    color={active ? Colors.lilac : Colors.textSecondary}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerTitle}>
                      {driver.name}
                      {isMe ? ' (Tú)' : ''}
                    </Text>
                    <Text style={styles.pickerSub}>
                      {isMe
                        ? 'Administrador · Auto-asignación'
                        : isAdminDriver
                          ? 'Administrador'
                          : driver.phone}
                    </Text>
                  </View>
                  <Badge
                    label={isMe ? 'Tú · Admin' : isAdminDriver ? 'Admin' : 'Repartidor'}
                    bg={isMe ? Colors.primarySoft : isAdminDriver ? Colors.skySoft : Colors.mintSoft}
                    text={isMe ? Colors.lilac : isAdminDriver ? Colors.sky : Colors.mint}
                    border={
                      isMe
                        ? Colors.primaryBorder
                        : isAdminDriver
                          ? Colors.skyBorder
                          : Colors.mintBorder
                    }
                  />
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.rowBetween, { marginTop: Spacing.sm }]}>
            <Text style={styles.pickerLabel}>Vehículo</Text>
            <Pressable
              onPress={() => {
                setQuickVehError(null);
                setQuickVehOpen((v) => !v);
              }}
              hitSlop={8}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.lilac }}>
                {quickVehOpen ? 'Ocultar' : '+ Agregar vehículo'}
              </Text>
            </Pressable>
          </View>

          {vehicles.length === 0 ? (
            <Text style={styles.helperText}>
              No tienes vehículos registrados todavía. Registra uno rápido aquí abajo para poder
              asignar la ruta.
            </Text>
          ) : (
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
                      size={18}
                      color={active ? Colors.lilac : Colors.textSecondary}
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
          )}

          {quickVehOpen ? (
            <View style={styles.noteBox}>
              <Text style={styles.noteLabel}>Registro rápido de vehículo</Text>
              <WarmInput
                label="Modelo"
                placeholder="Ej. Nissan NP300 / Auto propio"
                value={quickVehModel}
                onChangeText={setQuickVehModel}
              />
              <WarmInput
                label="Placas"
                placeholder="Ej. JAL-1234"
                autoCapitalize="characters"
                value={quickVehPlates}
                onChangeText={setQuickVehPlates}
              />
              {quickVehError ? (
                <Text style={[styles.escalationTitle, { color: Colors.dangerDark }]}>
                  {quickVehError}
                </Text>
              ) : null}
              <Button
                label={savingQuickVeh ? 'Guardando...' : 'Guardar vehículo'}
                icon="plus"
                variant="secondary"
                pill
                fullWidth
                loading={savingQuickVeh}
                onPress={() => void handleQuickCreateVehicle()}
              />
            </View>
          ) : null}

          <Button
            label={actionLoading ? 'Asignando...' : 'Confirmar asignación'}
            icon="check"
            variant="brand"
            pill
            size="lg"
            fullWidth
            loading={actionLoading}
            disabled={!selectedEmpId || !selectedVehId || actionLoading}
            onPress={() => {
              const iso = Number.isNaN(scheduledAtDate.getTime())
                ? order.eventStart
                : scheduledAtDate.toISOString();
              void handleRunAction(async () => {
                await assignOrderLogistics(order.id, selectedEmpId, selectedVehId, iso);
                setAssignModalOpen(false);
              });
            }}
            style={{ marginTop: Spacing.md }}
          />
        </ModalSheet>

        {/* Close Order Modal */}
        <ModalSheet
          visible={closeModalOpen}
          title="Cerrar pedido e inventario"
          subtitle="Confirma las piezas dañadas o faltantes para descontarlas del inventario disponible. Si pones 0, esas piezas regresan en buen estado."
          onClose={() => setCloseModalOpen(false)}
        >
          {closeDamages.length === 0 ? (
            <Text style={styles.helperText}>
              Sin daños ni faltantes registrados. Todo el mobiliario regresó íntegro.
            </Text>
          ) : (
            <View style={{ gap: Spacing.sm }}>
              {closeDamages.map((dmg, idx) => {
                const itemName =
                  order.items.find((i) => i.productId === dmg.productId)?.name ?? dmg.productId;
                return (
                  <View key={`${dmg.productId}-${idx}`} style={styles.damageItem}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.damageName}>{itemName}</Text>
                      <Badge
                        label={dmg.type === 'broken' ? 'Dañado' : 'Faltante'}
                        bg={dmg.type === 'broken' ? Colors.coralSoft : Colors.dangerSoft}
                        text={dmg.type === 'broken' ? Colors.coralWarm : Colors.dangerDark}
                        border={Colors.border}
                      />
                    </View>
                    <View style={[styles.rowBetween, { marginTop: 6 }]}>
                      <Text style={styles.pickerSub}>Cantidad a descontar:</Text>
                      <View style={styles.stepper}>
                        <Pressable
                          onPress={() =>
                            setCloseDamages((prev) =>
                              prev.map((d, i) =>
                                i === idx ? { ...d, quantity: Math.max(0, d.quantity - 1) } : d
                              )
                            )
                          }
                          style={styles.stepBtn}
                        >
                          <Icon name="minus" size={16} color={Colors.text} />
                        </Pressable>
                        <Text style={styles.stepVal}>{dmg.quantity}</Text>
                        <Pressable
                          onPress={() =>
                            setCloseDamages((prev) =>
                              prev.map((d, i) =>
                                i === idx ? { ...d, quantity: d.quantity + 1 } : d
                              )
                            )
                          }
                          style={styles.stepBtn}
                        >
                          <Icon name="plus" size={16} color={Colors.text} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          <WarmInput
            label="Observaciones de cierre"
            placeholder="Nota administrativa opcional..."
            value={closeNotes}
            onChangeText={setCloseNotes}
          />

          <Button
            label={actionLoading ? 'Cerrando pedido...' : 'Confirmar cierre definitivo'}
            icon="checkCircle"
            variant="success"
            pill
            size="lg"
            fullWidth
            loading={actionLoading}
            onPress={() =>
              void handleRunAction(async () => {
                await closeOrder(
                  order.id,
                  closeDamages.filter((d) => d.quantity > 0),
                  closeNotes.trim() || undefined
                );
                setCloseModalOpen(false);
              })
            }
          />
        </ModalSheet>

        {/* ARCO Confirmation Modal */}
        <ModalSheet
          visible={arcoModalOpen}
          title="Derechos ARCO · Anonimizar"
          subtitle="Se eliminarán teléfono, correo, WhatsApp y nombre personal del cliente"
          onClose={() => setArcoModalOpen(false)}
        >
          <Text style={styles.helperText}>
            Esta acción cumple con la solicitud de supresión de datos personales, conservando los
            folios contables y el inventario histórico. ¿Deseas continuar?
          </Text>
          <Button
            label={actionLoading ? 'Anonimizando...' : 'Confirmar anonimización ARCO'}
            icon="shield"
            variant="danger"
            pill
            size="lg"
            fullWidth
            loading={actionLoading}
            onPress={() =>
              void handleRunAction(async () => {
                await anonymizeCustomer(order.customer.id);
                setArcoModalOpen(false);
              })
            }
          />
        </ModalSheet>

        {/* Edit / Confirm Location Modal */}
        <ModalSheet
          visible={locationModalOpen}
          title="Ubicación del evento"
          subtitle="Edita la dirección, pega un link de Google Maps o confirma la ubicación"
          onClose={() => setLocationModalOpen(false)}
        >
          <WarmInput
            label="Dirección escrita"
            leftIcon="pin"
            value={locAddress}
            onChangeText={setLocAddress}
            placeholder="Calle, número exterior/interior, colonia"
          />
          <WarmInput
            label="Link de Google Maps (opcional)"
            leftIcon="directions"
            value={locMapsUrl}
            onChangeText={setLocMapsUrl}
            autoCapitalize="none"
            placeholder="https://maps.app.goo.gl/..."
          />
          <WarmInput
            label="Referencias / notas de entrega"
            multiline
            value={locNotes}
            onChangeText={setLocNotes}
            placeholder="Color de casa, entre calles, horario de acceso..."
          />
          <View style={styles.rowBetween}>
            <Text style={styles.pickerTitle}>Marcar ubicación como confirmada</Text>
            <WarmSwitch
              value={locConfirmed}
              accessibilityLabel="Marcar ubicación como confirmada"
              onValueChange={setLocConfirmed}
            />
          </View>
          {locError ? (
            <Text style={[styles.escalationTitle, { color: Colors.dangerDark }]}>{locError}</Text>
          ) : null}
          <Button
            label={locSaving ? 'Guardando ubicación...' : 'Guardar ubicación'}
            icon="checkCircle"
            variant="brand"
            pill
            size="lg"
            fullWidth
            loading={locSaving}
            onPress={() => void handleSaveLocation()}
          />
        </ModalSheet>

        {/* Evidence Photo Preview Modal */}
        <ModalSheet
          visible={Boolean(previewEvidence)}
          title={previewEvidence?.label ?? 'Evidencia fotográfica'}
          subtitle={previewEvidence?.fileKey ?? ''}
          onClose={() => setPreviewEvidence(null)}
        >
          {loadingPreview ? (
            <View style={{ padding: Spacing.xl, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={Colors.lilac} />
            </View>
          ) : previewUrl ? (
            <Image
              source={{ uri: previewUrl }}
              style={styles.previewImg}
              resizeMode="contain"
            />
          ) : (
            <Text style={styles.helperText}>
              {previewEvidence?.notes ?? 'Sin archivo multimedia adjunto.'}
            </Text>
          )}
          <Button
            label="Cerrar vista"
            variant="secondary"
            pill
            fullWidth
            onPress={() => setPreviewEvidence(null)}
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
  scrollContent: {
    paddingBottom: Spacing.xxxl * 1.4,
  },
  lightHeader: {
    backgroundColor: Colors.lightHeader,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: 46,
    borderBottomLeftRadius: Radii.xl,
    borderBottomRightRadius: Radii.xl,
  },
  lightHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  darkCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.darkPill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightHeaderCenter: {
    flex: 1,
    alignItems: 'center',
  },
  lightHeaderFolio: {
    ...Typography.numeric,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.lightHeaderText,
  },
  lightHeaderSub: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.lightHeaderSub,
  },
  darkPillBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    backgroundColor: Colors.darkPill,
  },
  darkPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bodyWrap: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md + 2,
  },
  heroCardOverlap: {
    marginTop: -28,
  },
  heroCardContent: {
    padding: Spacing.lg + 2,
    gap: Spacing.md + 2,
  },
  heroTop: {
    gap: Spacing.md,
  },
  customerName: {
    fontSize: 23,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  addressText: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  quickCircles: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  quickCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    paddingVertical: Spacing.md,
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  metricVal: {
    ...Typography.numeric,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  metricLabel: {
    ...Typography.numeric,
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  actionCard: {
    borderColor: Colors.primaryBorder,
  },
  modCard: {
    borderColor: Colors.primaryBorder,
  },
  escalationCard: {
    borderColor: Colors.coralBorder,
    backgroundColor: Colors.coralSoft,
  },
  escalationTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.coralWarm,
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
  noteBox: {
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  noteLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 3,
  },
  noteText: {
    fontSize: 13,
    color: Colors.text,
    lineHeight: 19,
  },
  sectionTitle: {
    ...Typography.sectionTitle,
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
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  compareColNew: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryBorder,
  },
  compareHeader: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  compareItem: {
    fontSize: 12,
    color: Colors.text,
  },
  compareTotal: {
    ...Typography.numeric,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  diffBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.skySoft,
    borderWidth: 1,
    borderColor: Colors.skyBorder,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.md,
  },
  diffLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.sky,
  },
  diffValue: {
    ...Typography.numeric,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.sky,
  },
  rowBtns: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  damageItem: {
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  damageQty: {
    ...Typography.numeric,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  damageName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
  },
  carouselArrows: {
    flexDirection: 'row',
    gap: Spacing.xs + 2,
  },
  arrowCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbRow: {
    gap: Spacing.sm + 2,
    paddingVertical: 2,
  },
  thumbCard: {
    width: 118,
    height: 118,
    borderRadius: 22,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  thumbImage: {
    ...StyleSheet.absoluteFill,
  },
  thumbFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbOverlay: {
    backgroundColor: 'rgba(10, 10, 12, 0.72)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
  },
  thumbTag: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  thumbLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 1,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    paddingVertical: 4,
  },
  activityAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityAvatarText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  activityTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  activityBody: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  previewImg: {
    width: '100%',
    height: 240,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSecondary,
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
    ...Typography.numeric,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  lineSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  lineSubVal: {
    ...Typography.numeric,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: 2,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  totalVal: {
    ...Typography.numeric,
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  pickerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSecondary,
  },
  pickerItemActive: {
    borderColor: Colors.lilac,
    backgroundColor: Colors.primarySoft,
  },
  pickerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  pickerSub: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    ...Typography.numeric,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    minWidth: 28,
    textAlign: 'center',
  },
});
