import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ConnectivityBanner } from '@/components/ConnectivityBanner';
import { Icon } from '@/components/Icon';
import { EmptyState, ModalSheet } from '@/components/ModalSheet';
import { Badge, FulfillmentStatusBadge } from '@/components/StatusBadge';
import { WarmInput } from '@/components/WarmInput';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';
import { captureAndCompressPhoto } from '@/services/mediaService';
import { ApiClientError, type EvidenceType, type SupportedImageMimeType } from '@/types/api';

export default function EmployeeRouteDetailScreen() {
  const { id, orderId } = useLocalSearchParams<{ id: string; orderId?: string }>();
  const router = useRouter();
  const {
    currentUser,
    fulfillments,
    isOnline,
    toggleChecklistItem,
    updateChecklistQty,
    startLoading,
    startRoute,
    startPickup,
    addPhotoEvidence,
    captureSignature,
    finishDelivery,
    addDamageReport,
    removeDamageReport,
    finishPickupReport,
  } = useApp();

  const route =
    fulfillments.find((f) => f.id === id) ??
    (orderId ? fulfillments.find((f) => f.orderId === orderId) : undefined);

  const [signatureModal, setSignatureModal] = useState(false);
  const [signedBy, setSignedBy] = useState(route?.customerName ?? '');

  const [photoPickerType, setPhotoPickerType] = useState<EvidenceType | null>(null);
  const [capturingPhoto, setCapturingPhoto] = useState(false);

  const [damageModal, setDamageModal] = useState(false);
  const [damageKind, setDamageKind] = useState<'damaged' | 'missing'>('damaged');
  const [damageProductId, setDamageProductId] = useState(
    route?.pickupChecklist[0]?.productId ?? ''
  );
  const [damageQty, setDamageQty] = useState(1);
  const [damageNotes, setDamageNotes] = useState('');
  const [damagePhotoUri, setDamagePhotoUri] = useState<string | undefined>(undefined);
  const [damageMimeType, setDamageMimeType] = useState<SupportedImageMimeType>('image/jpeg');

  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!route) {
    return (
      <AmbientBackground variant="field">
        <View style={styles.screen}>
          <EmptyState
            icon="route"
            title="Ruta no encontrada"
            message="La ruta seleccionada ya no está asignada a tu hoja."
          />
          <View style={{ paddingHorizontal: Spacing.lg }}>
            <Button label="Volver" pill onPress={() => router.back()} variant="secondary" />
          </View>
        </View>
      </AmbientBackground>
    );
  }

  const allLoadingDone = route.loadingChecklist.every((i) => i.done);
  const deliveryPhotos = route.evidences.filter((e) => e.type === 'delivery');
  const pickupPhotos = route.evidences.filter((e) => e.type === 'pickup');

  const runAsync = async (fn: () => Promise<void>) => {
    setActionError(null);
    setSubmitting(true);
    try {
      await fn();
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? `${err.message} (${err.code})` : 'No se pudo ejecutar.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCaptureEvidence = async (source: 'camera' | 'library') => {
    if (!photoPickerType) return;
    const evType = photoPickerType;
    setCapturingPhoto(true);
    setActionError(null);
    try {
      const photo = await captureAndCompressPhoto(source);
      if (!photo) {
        setCapturingPhoto(false);
        return;
      }

      const count =
        evType === 'delivery' ? deliveryPhotos.length + 1 : pickupPhotos.length + 1;
      await addPhotoEvidence(route.id, evType, {
        label:
          evType === 'delivery'
            ? `Foto entrega #${count} (${photo.width}x${photo.height})`
            : `Foto recolección #${count} (${photo.width}x${photo.height})`,
        notes: isOnline
          ? 'Comprimida JPEG 1280px · Subiendo vía Presigned URL'
          : 'Comprimida JPEG 1280px · En cola offline SQLite',
        localPhotoUri: photo.uri,
        mimeType: photo.mimeType,
      });
      setPhotoPickerType(null);
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : 'No se pudo capturar la imagen.'
      );
    } finally {
      setCapturingPhoto(false);
    }
  };

  const openDamageModal = () => {
    setDamageKind('damaged');
    setDamageProductId(route.pickupChecklist[0]?.productId ?? '');
    setDamageQty(1);
    setDamageNotes('');
    setDamagePhotoUri(undefined);
    setDamageModal(true);
  };

  const selectedDamageProduct = route.pickupChecklist.find(
    (c) => c.productId === damageProductId
  );
  const maxDamageQty = Math.max(1, selectedDamageProduct?.expectedQty ?? 1);

  const handleCaptureDamagePhoto = async (source: 'camera' | 'library') => {
    setCapturingPhoto(true);
    try {
      const photo = await captureAndCompressPhoto(source);
      if (photo) {
        setDamagePhotoUri(photo.uri);
        setDamageMimeType(photo.mimeType);
      }
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : 'Permiso de cámara o galería denegado.'
      );
    } finally {
      setCapturingPhoto(false);
    }
  };

  const handleSaveDamage = async () => {
    const prod = route.pickupChecklist.find((i) => i.productId === damageProductId);
    if (!prod) return;
    await runAsync(async () => {
      await addDamageReport(route.id, {
        productId: prod.productId,
        productName: prod.name,
        kind: damageKind,
        quantity: damageQty,
        notes: damageNotes.trim() || 'Reportado en sitio durante recolección.',
        hasPhoto: Boolean(damagePhotoUri),
        localPhotoUri: damagePhotoUri,
        mimeType: damageMimeType,
      });
      setDamageModal(false);
    });
  };

  return (
    <AmbientBackground variant="field">
      <View style={styles.screen}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <ConnectivityBanner onOpenOutbox={() => router.push('/employee/outbox')} />

          {actionError ? (
            <Card style={{ borderColor: Colors.dangerBorder, backgroundColor: Colors.dangerSoft }}>
              <Text style={[styles.stepTitle, { color: Colors.dangerDark, fontSize: 14 }]}>
                {actionError}
              </Text>
            </Card>
          ) : null}

          {/* Service Glass Header */}
          <Card highContrast borderRadius={Radii.xl}>
            <View style={styles.rowBetween}>
              <Badge
                label={`${route.scheduledTimeLabel} · #${route.orderFolio}`}
                bg={Colors.skySoft}
                text={Colors.sky}
                border={Colors.skyBorder}
                large
              />
              <FulfillmentStatusBadge status={route.status} large />
            </View>
            <Text style={styles.customerName}>{route.customerName}</Text>
            <Text style={styles.address}>
              {route.eventAddress} · {route.zoneName}
            </Text>

            <View style={styles.rowBtns}>
              <View style={{ flex: 1 }}>
                <Button
                  label="Abrir Maps"
                  icon="directions"
                  variant="secondary"
                  pill
                  onPress={() => {
                    const url =
                      route.mapsUrl?.trim() ||
                      `https://www.google.com/maps/search/?api=1&query=${route.lat},${route.lng}`;
                    Linking.openURL(url).catch(() =>
                      Alert.alert('Dirección', route.eventAddress)
                    );
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label="Llamar cliente"
                  icon="phone"
                  variant="secondary"
                  pill
                  onPress={() =>
                    Linking.openURL(`tel:${route.customerPhone}`).catch(() =>
                      Alert.alert('Teléfono', route.customerPhone)
                    )
                  }
                />
              </View>
            </View>
          </Card>

          {/* PHASE 1: WAREHOUSE LOADING */}
          {route.status === 'assigned' || route.status === 'loading' ? (
            <Card highContrast>
              <View style={styles.rowBetween}>
                <Text style={styles.stepTitle}>Fase 1 · Carga en bodega</Text>
                <Badge
                  label={`${route.loadingChecklist.filter((i) => i.done).length}/${route.loadingChecklist.length}`}
                  bg={Colors.skySoft}
                  text={Colors.sky}
                  border={Colors.skyBorder}
                  large
                />
              </View>

              <Text style={styles.stepHint}>
                Toca cada artículo para confirmar las piezas cargadas en tu unidad.
              </Text>

              {route.status === 'assigned' ? (
                <Button
                  label="EMPEZAR CARGA"
                  icon="warehouse"
                  variant="brand"
                  pill
                  size="lg"
                  fullWidth
                  loading={submitting}
                  onPress={() => void runAsync(() => startLoading(route.id))}
                />
              ) : null}

              <View style={styles.checklist}>
                {route.loadingChecklist.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => toggleChecklistItem(route.id, 'loading', item.id)}
                    style={[styles.checkRow, item.done && styles.checkRowDone]}
                  >
                    <View style={[styles.checkBox, item.done && styles.checkBoxDone]}>
                      {item.done ? <Icon name="check" size={18} color="#061A11" /> : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.checkName, item.done && styles.checkNameDone]}>
                        {item.name}
                      </Text>
                      <Text style={styles.checkQty}>Cantidad esperada: {item.expectedQty}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>

              {route.status === 'loading' ? (
                <Button
                  label="CARGA COMPLETA · SALIR A RUTA"
                  icon="truck"
                  variant="success"
                  pill
                  size="lg"
                  fullWidth
                  loading={submitting}
                  disabled={!allLoadingDone || submitting}
                  onPress={() => void runAsync(() => startRoute(route.id))}
                />
              ) : null}
            </Card>
          ) : null}

          {/* PHASE 2: ON-SITE DELIVERY */}
          {route.status === 'in_route' ? (
            <>
              <Card highContrast>
                <View style={styles.rowBetween}>
                  <Text style={styles.stepTitle}>Fase 2 · Entrega en sitio</Text>
                  <Badge
                    label={`${route.deliveryChecklist.filter((i) => i.done).length}/${route.deliveryChecklist.length}`}
                    bg={Colors.skySoft}
                    text={Colors.sky}
                    border={Colors.skyBorder}
                    large
                  />
                </View>

                <View style={styles.checklist}>
                  {route.deliveryChecklist.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => toggleChecklistItem(route.id, 'delivery', item.id)}
                      style={[styles.checkRow, item.done && styles.checkRowDone]}
                    >
                      <View style={[styles.checkBox, item.done && styles.checkBoxDone]}>
                        {item.done ? <Icon name="check" size={18} color="#061A11" /> : null}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.checkName, item.done && styles.checkNameDone]}>
                          {item.name}
                        </Text>
                        <Text style={styles.checkQty}>Entregar: {item.expectedQty} pzas</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              </Card>

              <Card highContrast>
                <Text style={styles.stepTitle}>Evidencia fotográfica y firma</Text>
                <Button
                  label="Tomar o elegir foto de entrega"
                  icon="camera"
                  variant="brand"
                  pill
                  size="lg"
                  fullWidth
                  onPress={() => setPhotoPickerType('delivery')}
                />

                {deliveryPhotos.length > 0 ? (
                  <View style={styles.evidenceList}>
                    {deliveryPhotos.map((ev) => (
                      <View key={ev.id} style={styles.evidencePill}>
                        <Icon name="checkCircle" size={17} color={Colors.mint} />
                        <Text style={styles.evidencePillText}>
                          {ev.label} {ev.localOnly ? '(Cola offline)' : ''}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <Button
                  label={
                    route.hasSignature
                      ? `Firmado por: ${route.signedBy}`
                      : 'Capturar firma del cliente'
                  }
                  icon="signature"
                  variant={route.hasSignature ? 'success' : 'secondary'}
                  pill
                  size="lg"
                  fullWidth
                  onPress={() => {
                    setSignedBy(route.customerName);
                    setSignatureModal(true);
                  }}
                />

                <Button
                  label="FINALIZAR ENTREGA"
                  icon="checkCircle"
                  variant="success"
                  pill
                  size="lg"
                  fullWidth
                  loading={submitting}
                  onPress={() => void runAsync(() => finishDelivery(route.id))}
                />
              </Card>
            </>
          ) : null}

          {/* PHASE 2.5: DELIVERED -> START PICKUP */}
          {route.status === 'delivered' ? (
            <Card highContrast style={{ borderColor: Colors.coralBorder }}>
              <View style={styles.doneBanner}>
                <Icon name="checkCircle" size={30} color={Colors.mint} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.doneTitle}>Entrega registrada con éxito</Text>
                  <Text style={styles.stepHint}>
                    Cuando regreses por el mobiliario al término del evento, inicia la fase de
                    recolección en sitio.
                  </Text>
                </View>
              </View>
              <Button
                label="INICIAR RECOLECCIÓN"
                icon="truck"
                variant="warning"
                pill
                size="lg"
                fullWidth
                loading={submitting}
                onPress={() => void runAsync(() => startPickup(route.id))}
              />
              <Button
                label="Volver a hoja de ruta"
                icon="back"
                variant="secondary"
                pill
                size="lg"
                fullWidth
                onPress={() => router.back()}
              />
            </Card>
          ) : null}

          {/* PHASE 3: PICKUP & DAMAGE REPORTING */}
          {route.status === 'in_pickup' ? (
            <>
              <Card highContrast>
                <Text style={styles.stepTitle}>Fase 3 · Conteo de recolección</Text>
                <Text style={styles.stepHint}>
                  Ajusta las piezas recuperadas en buen estado. Si falta o se dañó mobiliario,
                  repórtalo abajo con foto.
                </Text>

                <View style={styles.checklist}>
                  {route.pickupChecklist.map((item) => {
                    const diff = item.expectedQty - item.checkedQty;
                    return (
                      <View
                        key={item.id}
                        style={[styles.pickupCard, item.done && styles.checkRowDone]}
                      >
                        <Pressable
                          onPress={() => toggleChecklistItem(route.id, 'pickup', item.id)}
                          style={styles.pickupHeader}
                        >
                          <View style={[styles.checkBox, item.done && styles.checkBoxDone]}>
                            {item.done ? <Icon name="check" size={18} color="#061A11" /> : null}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.checkName}>{item.name}</Text>
                            <Text style={styles.checkQty}>
                              Esperadas: {item.expectedQty} ·{' '}
                              {diff > 0 ? `Diferencia: -${diff}` : 'Completo'}
                            </Text>
                          </View>
                        </Pressable>

                        <View style={styles.stepperRow}>
                          <Text style={styles.stepperLabel}>Recogidas:</Text>
                          <View style={styles.stepper}>
                            <Pressable
                              disabled={item.checkedQty <= 0}
                              onPress={() =>
                                updateChecklistQty(
                                  route.id,
                                  'pickup',
                                  item.id,
                                  item.checkedQty - 1
                                )
                              }
                              style={[
                                styles.stepBtn,
                                item.checkedQty <= 0 && { opacity: 0.35 },
                              ]}
                            >
                              <Icon name="minus" size={19} color={Colors.text} />
                            </Pressable>
                            <Text style={styles.stepVal}>{item.checkedQty}</Text>
                            <Pressable
                              disabled={item.checkedQty >= item.expectedQty}
                              onPress={() =>
                                updateChecklistQty(
                                  route.id,
                                  'pickup',
                                  item.id,
                                  item.checkedQty + 1
                                )
                              }
                              style={[
                                styles.stepBtn,
                                item.checkedQty >= item.expectedQty && { opacity: 0.35 },
                              ]}
                            >
                              <Icon name="plus" size={19} color={Colors.text} />
                            </Pressable>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </Card>

              <Card highContrast>
                <View style={styles.rowBetween}>
                  <Text style={styles.stepTitle}>Evidencias y mermas</Text>
                  <Badge
                    label={`${route.damageReports.length}`}
                    bg={Colors.coralSoft}
                    text={Colors.coralWarm}
                    border={Colors.coralBorder}
                  />
                </View>

                <Button
                  label="Tomar o elegir foto de recolección"
                  icon="camera"
                  variant="brand"
                  pill
                  size="lg"
                  fullWidth
                  onPress={() => setPhotoPickerType('pickup')}
                />

                {pickupPhotos.length > 0 ? (
                  <View style={styles.evidenceList}>
                    {pickupPhotos.map((ev) => (
                      <View key={ev.id} style={styles.evidencePill}>
                        <Icon name="checkCircle" size={17} color={Colors.mint} />
                        <Text style={styles.evidencePillText}>
                          {ev.label} {ev.localOnly ? '(Cola offline)' : ''}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {route.damageReports.map((dr) => (
                  <View key={dr.id} style={styles.damageBox}>
                    <View style={styles.rowBetween}>
                      <Badge
                        label={dr.kind === 'damaged' ? 'Dañado' : 'Faltante'}
                        bg={dr.kind === 'damaged' ? Colors.coralSoft : Colors.dangerSoft}
                        text={dr.kind === 'damaged' ? Colors.coralWarm : Colors.dangerDark}
                        border={
                          dr.kind === 'damaged' ? Colors.coralBorder : Colors.dangerBorder
                        }
                      />
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                        <Text style={styles.damageQty}>{dr.quantity} pzas</Text>
                        <Pressable
                          onPress={() => removeDamageReport(route.id, dr.id)}
                          hitSlop={8}
                          style={({ pressed }) => [
                            styles.deleteDamageBtn,
                            pressed && { opacity: 0.72 },
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`Eliminar reporte de ${dr.productName}`}
                        >
                          <Icon name="close" size={14} color={Colors.dangerDark} />
                        </Pressable>
                      </View>
                    </View>
                    <Text style={styles.checkName}>{dr.productName}</Text>
                    <Text style={styles.checkQty}>{dr.notes}</Text>
                  </View>
                ))}

                <Button
                  label="Reportar daño o faltante"
                  icon="warning"
                  variant="warning"
                  pill
                  size="lg"
                  fullWidth
                  onPress={openDamageModal}
                />

                <Button
                  label="ENVIAR REPORTE FINAL"
                  icon="checkCircle"
                  variant="success"
                  pill
                  size="lg"
                  fullWidth
                  loading={submitting}
                  onPress={() => void runAsync(() => finishPickupReport(route.id))}
                />
              </Card>
            </>
          ) : null}

          {/* COMPLETED SUMMARY */}
          {route.status === 'completed' ? (
            <Card highContrast style={{ borderColor: Colors.mintBorder }}>
              <View style={styles.doneBanner}>
                <Icon name="checkCircle" size={30} color={Colors.mint} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.doneTitle}>Reporte de recolección enviado</Text>
                  <Text style={styles.stepHint}>
                    {isOnline
                      ? 'Estado actualizado y listo para cierre administrativo.'
                      : 'Guardado en SQLite Outbox. Se sincronizará al recuperar señal.'}
                  </Text>
                </View>
              </View>
              {currentUser?.role === 'admin' || currentUser?.apiRole === 'superadmin' ? (
                <Button
                  label="Ir al pedido para cierre definitivo"
                  icon="checkCircle"
                  variant="success"
                  pill
                  size="lg"
                  fullWidth
                  onPress={() => router.replace(`/admin/orders/${route.orderId}`)}
                />
              ) : null}
              <Button
                label="Volver a hoja de ruta"
                icon="back"
                variant="primary"
                pill
                size="lg"
                fullWidth
                onPress={() => router.back()}
              />
            </Card>
          ) : null}
        </ScrollView>

        {/* Camera / Gallery Picker Modal */}
        <ModalSheet
          visible={Boolean(photoPickerType)}
          title={
            photoPickerType === 'delivery'
              ? 'Evidencia fotográfica de entrega'
              : 'Evidencia fotográfica de recolección'
          }
          subtitle="Se redimensiona automáticamente a 1280px JPEG (75%)"
          onClose={() => setPhotoPickerType(null)}
        >
          <Button
            label={capturingPhoto ? 'Procesando imagen...' : 'Abrir cámara'}
            icon="camera"
            variant="brand"
            pill
            size="lg"
            fullWidth
            loading={capturingPhoto}
            onPress={() => void handleCaptureEvidence('camera')}
          />
          <Button
            label="Elegir desde galería"
            icon="upload"
            variant="secondary"
            pill
            size="lg"
            fullWidth
            disabled={capturingPhoto}
            onPress={() => void handleCaptureEvidence('library')}
          />
        </ModalSheet>

        {/* Signature Modal */}
        <ModalSheet
          visible={signatureModal}
          title="Firma de conformidad"
          subtitle="Registro de recepción en sitio"
          onClose={() => setSignatureModal(false)}
        >
          <View style={styles.signaturePad}>
            <Icon name="signature" size={38} color={Colors.lilac} />
            <Text style={styles.sigPadText}>Firma de conformidad digital</Text>
          </View>
          <WarmInput
            label="Nombre de quien recibe"
            value={signedBy}
            onChangeText={setSignedBy}
            placeholder="Nombre completo"
          />
          <Button
            label="Guardar firma"
            icon="check"
            variant="brand"
            pill
            size="lg"
            fullWidth
            onPress={() => {
              captureSignature(route.id, signedBy);
              setSignatureModal(false);
            }}
          />
        </ModalSheet>

        {/* Damage Report Modal */}
        <ModalSheet
          visible={damageModal}
          title="Reportar daño o faltante"
          subtitle={`Pedido ${route.orderFolio}`}
          onClose={() => setDamageModal(false)}
        >
          <Text style={styles.fieldLabel}>Tipo de incidencia</Text>
          <View style={styles.rowBtns}>
            <Pressable
              onPress={() => setDamageKind('damaged')}
              style={[
                styles.kindBtn,
                damageKind === 'damaged' && {
                  borderColor: Colors.coralBorder,
                  backgroundColor: Colors.coralSoft,
                },
              ]}
            >
              <Text
                style={[
                  styles.kindText,
                  damageKind === 'damaged' && { color: Colors.coralWarm },
                ]}
              >
                Dañado
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setDamageKind('missing')}
              style={[
                styles.kindBtn,
                damageKind === 'missing' && {
                  borderColor: Colors.dangerBorder,
                  backgroundColor: Colors.dangerSoft,
                },
              ]}
            >
              <Text
                style={[
                  styles.kindText,
                  damageKind === 'missing' && { color: Colors.dangerDark },
                ]}
              >
                Faltante
              </Text>
            </Pressable>
          </View>

          <Text style={styles.fieldLabel}>Artículo afectado (1 artículo por reporte)</Text>
          <View style={{ gap: Spacing.xs + 2 }}>
            {route.pickupChecklist.map((c) => {
              const active = damageProductId === c.productId;
              return (
                <Pressable
                  key={c.productId}
                  onPress={() => {
                    setDamageProductId(c.productId);
                    setDamageQty((prev) => Math.min(Math.max(1, prev), Math.max(1, c.expectedQty)));
                  }}
                  style={[styles.prodOpt, active && styles.prodOptActive]}
                >
                  <Icon
                    name={active ? 'checkCircle' : 'inventory'}
                    size={17}
                    color={active ? Colors.lilac : Colors.textSecondary}
                  />
                  <Text style={styles.prodOptText}>
                    {c.name} (máx. {c.expectedQty})
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.stepperRow}>
            <Text style={styles.fieldLabel}>Cantidad afectada (máx. {maxDamageQty})</Text>
            <View style={styles.stepper}>
              <Pressable
                disabled={damageQty <= 1}
                onPress={() => setDamageQty((q) => Math.max(1, q - 1))}
                style={[styles.stepBtn, damageQty <= 1 && { opacity: 0.35 }]}
              >
                <Icon name="minus" size={16} color={Colors.text} />
              </Pressable>
              <Text style={styles.stepVal}>{damageQty}</Text>
              <Pressable
                disabled={damageQty >= maxDamageQty}
                onPress={() => setDamageQty((q) => Math.min(maxDamageQty, q + 1))}
                style={[styles.stepBtn, damageQty >= maxDamageQty && { opacity: 0.35 }]}
              >
                <Icon name="plus" size={16} color={Colors.text} />
              </Pressable>
            </View>
          </View>

          <WarmInput
            label="Notas"
            multiline
            placeholder="Describe el daño o motivo del faltante..."
            value={damageNotes}
            onChangeText={setDamageNotes}
          />

          <View style={styles.rowBtns}>
            <View style={{ flex: 1 }}>
              <Button
                label="Cámara"
                icon="camera"
                variant="secondary"
                pill
                loading={capturingPhoto}
                onPress={() => void handleCaptureDamagePhoto('camera')}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                label="Galería"
                icon="upload"
                variant="secondary"
                pill
                disabled={capturingPhoto}
                onPress={() => void handleCaptureDamagePhoto('library')}
              />
            </View>
          </View>

          {damagePhotoUri ? (
            <Image source={{ uri: damagePhotoUri }} style={styles.damageThumb} />
          ) : null}

          <Button
            label={submitting ? 'Guardando...' : 'Guardar reporte'}
            icon="warning"
            variant="warning"
            pill
            size="lg"
            fullWidth
            loading={submitting}
            onPress={() => void handleSaveDamage()}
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
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxxl * 1.4,
    gap: Spacing.lg,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  rowBtns: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  customerName: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
  },
  address: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  stepTitle: {
    ...Typography.sectionTitle,
  },
  stepHint: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  checklist: {
    gap: Spacing.sm + 2,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md + 2,
    minHeight: 68,
    borderRadius: Radii.md + 2,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSecondary,
  },
  checkRowDone: {
    borderColor: Colors.mintBorder,
    backgroundColor: Colors.mintSoft,
  },
  checkBox: {
    width: 32,
    height: 32,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxDone: {
    backgroundColor: Colors.mintStrong,
    borderColor: Colors.mint,
  },
  checkName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  checkNameDone: {
    color: Colors.mint,
  },
  checkQty: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  evidenceList: {
    gap: 6,
  },
  evidencePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.mintSoft,
    borderRadius: Radii.md,
    padding: Spacing.sm + 3,
    borderWidth: 1,
    borderColor: Colors.mintBorder,
  },
  evidencePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.mint,
    flex: 1,
  },
  pickupCard: {
    padding: Spacing.md + 2,
    borderRadius: Radii.md + 2,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSecondary,
    gap: Spacing.md,
  },
  pickupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
  },
  stepperLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    ...Typography.numeric,
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    minWidth: 34,
    textAlign: 'center',
  },
  damageBox: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.coralSoft,
    borderWidth: 1,
    borderColor: Colors.coralBorder,
    gap: 4,
  },
  damageQty: {
    ...Typography.numeric,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  deleteDamageBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  damageThumb: {
    width: '100%',
    height: 150,
    borderRadius: Radii.md,
  },
  doneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  doneTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  signaturePad: {
    height: 120,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  sigPadText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.lilac,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  kindBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSecondary,
    alignItems: 'center',
  },
  kindText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  prodOpt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSecondary,
  },
  prodOptActive: {
    borderColor: Colors.lilac,
    backgroundColor: Colors.primarySoft,
  },
  prodOptText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
});
