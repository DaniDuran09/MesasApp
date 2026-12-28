import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ConnectivityBanner } from '@/components/ConnectivityBanner';
import { Icon } from '@/components/Icon';
import { EmptyState, ModalSheet } from '@/components/ModalSheet';
import { Badge, FulfillmentStatusBadge } from '@/components/StatusBadge';
import { Colors, Radii, Spacing } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';

export default function EmployeeRouteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topOffset = Platform.OS === 'ios' ? Spacing.md : insets.top + 56 + Spacing.md;
  const {
    fulfillments,
    isOnline,
    toggleChecklistItem,
    updateChecklistQty,
    startLoading,
    startRoute,
    addSimulatedEvidence,
    captureSignature,
    finishDelivery,
    addDamageReport,
    finishPickupReport,
  } = useApp();

  const route = fulfillments.find((f) => f.id === id);

  const [signatureModal, setSignatureModal] = useState(false);
  const [signedBy, setSignedBy] = useState(route?.customerName ?? '');
  const [damageModal, setDamageModal] = useState(false);
  const [damageKind, setDamageKind] = useState<'damaged' | 'missing'>('damaged');
  const [damageProductId, setDamageProductId] = useState('');
  const [damageQty, setDamageQty] = useState(1);
  const [damageNotes, setDamageNotes] = useState('');
  const [damageHasPhoto, setDamageHasPhoto] = useState(true);

  if (!route) {
    return (
      <AmbientBackground variant="field">
        <View style={styles.screen}>
          <EmptyState
            icon="route"
            title="Servicio no encontrado"
            message="No se encontró la hoja de ruta solicitada."
          />
        </View>
      </AmbientBackground>
    );
  }

  const allLoadingDone =
    route.loadingChecklist.length === 0 || route.loadingChecklist.every((c) => c.done);
  const allDeliveryDone =
    route.deliveryChecklist.length === 0 || route.deliveryChecklist.every((c) => c.done);
  const deliveryPhotos = route.evidences.filter((e) => e.type === 'delivery');
  const pickupPhotos = route.evidences.filter((e) => e.type === 'pickup');

  const openDamageModal = () => {
    setDamageProductId(route.pickupChecklist[0]?.productId ?? '');
    setDamageQty(1);
    setDamageNotes('');
    setDamageHasPhoto(true);
    setDamageKind('damaged');
    setDamageModal(true);
  };

  const handleSaveDamage = () => {
    const selected = route.pickupChecklist.find((c) => c.productId === damageProductId);
    if (!selected) return;
    addDamageReport(route.id, {
      productId: selected.productId,
      productName: selected.name,
      kind: damageKind,
      quantity: damageQty,
      notes:
        damageNotes.trim() ||
        (damageKind === 'damaged'
          ? 'Daño detectado durante revisión en sitio.'
          : 'Faltante detectado en conteo final.'),
      hasPhoto: damageHasPhoto,
    });
    if (damageHasPhoto) {
      addSimulatedEvidence(
        route.id,
        'damage',
        `Evidencia ${damageKind === 'damaged' ? 'daño' : 'faltante'}: ${damageQty} ${selected.name}`,
        damageNotes.trim() || undefined
      );
    }
    setDamageModal(false);
  };

  return (
    <AmbientBackground variant="field">
      <View style={styles.screen}>
        <Stack.Screen options={{ title: `Servicio ${route.orderFolio}` }} />

        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[styles.content, { paddingTop: topOffset }]}
          showsVerticalScrollIndicator={false}
        >
          <ConnectivityBanner onOpenOutbox={() => router.push('/employee/outbox')} />

          {/* High-contrast service header */}
          <Card highContrast elevated>
            <View style={styles.rowBetween}>
              <Text style={styles.folio}>Pedido {route.orderFolio}</Text>
              <FulfillmentStatusBadge status={route.status} large />
            </View>
            <Text style={styles.customerName}>{route.customerName}</Text>
            <Text style={styles.address}>{route.eventAddress}</Text>
            <View style={styles.rowBtns}>
              <View style={{ flex: 1 }}>
                <Button
                  label="Navegar"
                  icon="directions"
                  variant="secondary"
                  fullWidth
                  onPress={() =>
                    Linking.openURL(
                      `https://www.google.com/maps/search/?api=1&query=${route.lat},${route.lng}`
                    ).catch(() => Alert.alert('Dirección', route.eventAddress))
                  }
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
          </Card>

          {/* PHASE 1: LOADING (assigned -> loading -> in_route) */}
          {route.status === 'assigned' || route.status === 'loading' ? (
            <Card highContrast>
              <Text style={styles.stepTitle}>1. Checklist de carga en bodega</Text>
              <Text style={styles.stepHint}>
                Toca cada artículo conforme lo subas al vehículo.
              </Text>

              <View style={styles.checklist}>
                {route.loadingChecklist.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => toggleChecklistItem(route.id, 'loading', item.id)}
                    style={[styles.checkRow, item.done && styles.checkRowDone]}
                  >
                    <View style={[styles.checkBox, item.done && styles.checkBoxDone]}>
                      {item.done ? (
                        <Icon name="check" size={20} color={Colors.textInverse} />
                      ) : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.checkName, item.done && styles.checkNameDone]}>
                        {item.name}
                      </Text>
                      <Text style={styles.checkQty}>Cantidad: {item.expectedQty} pzas</Text>
                    </View>
                  </Pressable>
                ))}
              </View>

              {route.status === 'assigned' ? (
                <Button
                  label="Iniciar carga en bodega"
                  icon="warehouse"
                  size="lg"
                  fullWidth
                  onPress={() => startLoading(route.id)}
                />
              ) : (
                <Button
                  label={
                    allLoadingDone
                      ? 'Confirmar carga y salir a ruta'
                      : 'Marca todos los artículos'
                  }
                  icon="truck"
                  variant="success"
                  size="lg"
                  fullWidth
                  disabled={!allLoadingDone}
                  onPress={() => startRoute(route.id)}
                />
              )}
            </Card>
          ) : null}

          {/* PHASE 2: DELIVERY (in_route -> delivered) */}
          {route.status === 'in_route' ? (
            <>
              <Card highContrast>
                <Text style={styles.stepTitle}>2. Checklist de entrega al cliente</Text>
                <Text style={styles.stepHint}>
                  Verifica cada artículo entregado en el domicilio.
                </Text>
                <View style={styles.checklist}>
                  {route.deliveryChecklist.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => toggleChecklistItem(route.id, 'delivery', item.id)}
                      style={[styles.checkRow, item.done && styles.checkRowDone]}
                    >
                      <View style={[styles.checkBox, item.done && styles.checkBoxDone]}>
                        {item.done ? (
                          <Icon name="check" size={20} color={Colors.textInverse} />
                        ) : null}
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
                <Text style={styles.stepTitle}>3. Evidencia fotográfica y firma</Text>
                <Text style={styles.stepHint}>
                  {isOnline
                    ? 'Las fotos se subirán vía Presigned URL (simulado).'
                    : 'Modo Offline activo: las fotos y la entrega se guardarán en tu Outbox local.'}
                </Text>

                <Button
                  label="Foto de entrega (simulada)"
                  icon="camera"
                  variant="secondary"
                  size="lg"
                  fullWidth
                  onPress={() =>
                    addSimulatedEvidence(
                      route.id,
                      'delivery',
                      `Foto entrega #${deliveryPhotos.length + 1}`,
                      isOnline ? 'Lista para Presigned URL' : 'Guardada localmente en Outbox'
                    )
                  }
                />

                {deliveryPhotos.length > 0 ? (
                  <View style={styles.evidenceList}>
                    {deliveryPhotos.map((ev) => (
                      <View key={ev.id} style={styles.evidencePill}>
                        <Icon name="checkCircle" size={18} color={Colors.successDark} />
                        <Text style={styles.evidencePillText}>
                          {ev.label} {ev.localOnly ? '(Offline)' : ''}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <Button
                  label={
                    route.hasSignature
                      ? `Firmado por ${route.signedBy}`
                      : 'Capturar firma del cliente'
                  }
                  icon="signature"
                  variant={route.hasSignature ? 'success' : 'secondary'}
                  size="lg"
                  fullWidth
                  onPress={() => setSignatureModal(true)}
                />

                <Button
                  label={isOnline ? 'FINALIZAR ENTREGA' : 'FINALIZAR ENTREGA (OFFLINE)'}
                  icon="checkCircle"
                  variant="success"
                  size="lg"
                  fullWidth
                  disabled={!allDeliveryDone}
                  onPress={() => finishDelivery(route.id)}
                />
              </Card>
            </>
          ) : null}

          {/* PHASE 3: PICKUP (in_pickup -> completed) */}
          {route.status === 'in_pickup' ? (
            <>
              <Card highContrast>
                <Text style={styles.stepTitle}>Auditoría de recolección</Text>
                <Text style={styles.stepHint}>
                  Ajusta el conteo físico recuperado y marca cada línea verificada.
                </Text>

                <View style={styles.checklist}>
                  {route.pickupChecklist.map((item) => {
                    const missing = item.expectedQty - item.checkedQty;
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
                            {item.done ? (
                              <Icon name="check" size={20} color={Colors.textInverse} />
                            ) : null}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.checkName}>{item.name}</Text>
                            <Text style={styles.checkQty}>
                              Esperado: {item.expectedQty} pzas
                            </Text>
                          </View>
                          {missing > 0 ? (
                            <Badge
                              label={`-${missing}`}
                              bg={Colors.dangerSoft}
                              text={Colors.dangerDark}
                              border={Colors.dangerBorder}
                            />
                          ) : null}
                        </Pressable>

                        <View style={styles.stepperRow}>
                          <Text style={styles.stepperLabel}>Recuperadas:</Text>
                          <View style={styles.stepper}>
                            <Pressable
                              onPress={() =>
                                updateChecklistQty(
                                  route.id,
                                  'pickup',
                                  item.id,
                                  item.checkedQty - 1
                                )
                              }
                              style={styles.stepBtn}
                            >
                              <Icon name="minus" size={20} color={Colors.text} />
                            </Pressable>
                            <Text style={styles.stepVal}>{item.checkedQty}</Text>
                            <Pressable
                              onPress={() =>
                                updateChecklistQty(
                                  route.id,
                                  'pickup',
                                  item.id,
                                  item.checkedQty + 1
                                )
                              }
                              style={styles.stepBtn}
                            >
                              <Icon name="plus" size={20} color={Colors.text} />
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
                    bg={Colors.warningSoft}
                    text={Colors.warningDark}
                    border={Colors.warningBorder}
                  />
                </View>

                <Button
                  label="Foto de recolección (simulada)"
                  icon="camera"
                  variant="secondary"
                  size="lg"
                  fullWidth
                  onPress={() =>
                    addSimulatedEvidence(
                      route.id,
                      'pickup',
                      `Foto recolección #${pickupPhotos.length + 1}`,
                      isOnline ? 'Lista para Presigned URL' : 'Guardada localmente en Outbox'
                    )
                  }
                />

                {pickupPhotos.length > 0 ? (
                  <View style={styles.evidenceList}>
                    {pickupPhotos.map((ev) => (
                      <View key={ev.id} style={styles.evidencePill}>
                        <Icon name="checkCircle" size={18} color={Colors.successDark} />
                        <Text style={styles.evidencePillText}>
                          {ev.label} {ev.localOnly ? '(Offline)' : ''}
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
                        bg={dr.kind === 'damaged' ? Colors.warningSoft : Colors.dangerSoft}
                        text={dr.kind === 'damaged' ? Colors.warningDark : Colors.dangerDark}
                        border={
                          dr.kind === 'damaged' ? Colors.warningBorder : Colors.dangerBorder
                        }
                      />
                      <Text style={styles.damageQty}>{dr.quantity} pzas</Text>
                    </View>
                    <Text style={styles.checkName}>{dr.productName}</Text>
                    <Text style={styles.checkQty}>{dr.notes}</Text>
                  </View>
                ))}

                <Button
                  label="Reportar daño o faltante"
                  icon="warning"
                  variant="warning"
                  size="lg"
                  fullWidth
                  onPress={openDamageModal}
                />

                <Button
                  label="ENVIAR REPORTE FINAL"
                  icon="checkCircle"
                  variant="success"
                  size="lg"
                  fullWidth
                  onPress={() => finishPickupReport(route.id)}
                />
              </Card>
            </>
          ) : null}

          {/* COMPLETED / DELIVERED SUMMARY */}
          {route.status === 'delivered' || route.status === 'completed' ? (
            <Card highContrast style={{ borderColor: Colors.successDark }}>
              <View style={styles.doneBanner}>
                <Icon name="checkCircle" size={32} color={Colors.successDark} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.doneTitle}>
                    {route.status === 'delivered'
                      ? 'Entrega registrada con éxito'
                      : 'Reporte de recolección enviado'}
                  </Text>
                  <Text style={styles.stepHint}>
                    {isOnline
                      ? 'Estado actualizado y listo para seguimiento del administrador.'
                      : 'Guardado en la cola offline. Se sincronizará al recuperar señal.'}
                  </Text>
                </View>
              </View>
              <Button
                label="Volver a hoja de ruta"
                icon="back"
                variant="primary"
                size="lg"
                fullWidth
                onPress={() => router.back()}
              />
            </Card>
          ) : null}
        </ScrollView>

        {/* Signature Modal */}
        <ModalSheet
          visible={signatureModal}
          title="Firma de conformidad"
          subtitle="Simulación visual de captura de firma en pantalla"
          onClose={() => setSignatureModal(false)}
        >
          <View style={styles.signaturePad}>
            <Icon name="signature" size={44} color={Colors.primary} />
            <Text style={styles.sigPadText}>Área de trazo táctil (simulada en demo)</Text>
          </View>
          <Text style={styles.fieldLabel}>Nombre de quien recibe</Text>
          <TextInput
            style={styles.textInput}
            value={signedBy}
            onChangeText={setSignedBy}
            placeholder="Nombre completo"
            placeholderTextColor={Colors.textMuted}
          />
          <Button
            label="Guardar firma"
            icon="check"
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
                  borderColor: Colors.warningDark,
                  backgroundColor: Colors.warningSoft,
                },
              ]}
            >
              <Text style={styles.kindText}>Dañado</Text>
            </Pressable>
            <Pressable
              onPress={() => setDamageKind('missing')}
              style={[
                styles.kindBtn,
                damageKind === 'missing' && {
                  borderColor: Colors.dangerDark,
                  backgroundColor: Colors.dangerSoft,
                },
              ]}
            >
              <Text style={styles.kindText}>Faltante</Text>
            </Pressable>
          </View>

          <Text style={styles.fieldLabel}>Artículo afectado</Text>
          <View style={{ gap: Spacing.xs + 2 }}>
            {route.pickupChecklist.map((c) => {
              const active = damageProductId === c.productId;
              return (
                <Pressable
                  key={c.productId}
                  onPress={() => setDamageProductId(c.productId)}
                  style={[styles.prodOpt, active && styles.prodOptActive]}
                >
                  <Icon
                    name={active ? 'checkCircle' : 'inventory'}
                    size={18}
                    color={active ? Colors.primary : Colors.textMuted}
                  />
                  <Text style={styles.prodOptText}>{c.name}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.stepperRow}>
            <Text style={styles.fieldLabel}>Cantidad afectada</Text>
            <View style={styles.stepper}>
              <Pressable
                onPress={() => setDamageQty((q) => Math.max(1, q - 1))}
                style={styles.stepBtn}
              >
                <Icon name="minus" size={18} color={Colors.text} />
              </Pressable>
              <Text style={styles.stepVal}>{damageQty}</Text>
              <Pressable
                onPress={() => setDamageQty((q) => q + 1)}
                style={styles.stepBtn}
              >
                <Icon name="plus" size={18} color={Colors.text} />
              </Pressable>
            </View>
          </View>

          <Text style={styles.fieldLabel}>Notas</Text>
          <TextInput
            style={[styles.textInput, { minHeight: 72, textAlignVertical: 'top' }]}
            multiline
            placeholder="Describe el daño o motivo del faltante..."
            value={damageNotes}
            onChangeText={setDamageNotes}
            placeholderTextColor={Colors.textMuted}
          />

          <Pressable
            onPress={() => setDamageHasPhoto((v) => !v)}
            style={styles.photoToggle}
          >
            <Icon
              name={damageHasPhoto ? 'checkCircle' : 'camera'}
              size={20}
              color={damageHasPhoto ? Colors.successDark : Colors.textMuted}
            />
            <Text style={styles.photoToggleText}>
              Adjuntar foto de evidencia (simulada)
            </Text>
          </Pressable>

          <Button
            label="Guardar reporte"
            icon="warning"
            variant="warning"
            size="lg"
            fullWidth
            onPress={handleSaveDamage}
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
    paddingTop: 72,
    paddingBottom: Spacing.xxxl * 1.3,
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
  folio: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  customerName: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text,
  },
  address: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textSecondary,
    lineHeight: 21,
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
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
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.fieldBorder,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  checkRowDone: {
    borderColor: Colors.successDark,
    backgroundColor: 'rgba(240, 253, 244, 0.85)',
  },
  checkBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.text,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxDone: {
    backgroundColor: Colors.successDark,
    borderColor: Colors.successDark,
  },
  checkName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  checkNameDone: {
    color: Colors.successDark,
  },
  checkQty: {
    fontSize: 13,
    fontWeight: '700',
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
    backgroundColor: 'rgba(240, 253, 244, 0.88)',
    borderRadius: Radii.sm + 2,
    padding: Spacing.sm + 2,
    borderWidth: 1,
    borderColor: Colors.successBorder,
  },
  evidencePillText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.successDark,
  },
  pickupCard: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.fieldBorder,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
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
    fontWeight: '800',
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
    borderRadius: Radii.md,
    backgroundColor: Colors.glassSurfaceStrong,
    borderWidth: 1.5,
    borderColor: Colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.text,
    minWidth: 38,
    textAlign: 'center',
  },
  damageBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.68)',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    padding: Spacing.md,
    gap: 4,
  },
  damageQty: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.text,
  },
  doneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  doneTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.successDark,
  },
  signaturePad: {
    height: 140,
    borderRadius: Radii.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Colors.primaryBorder,
    backgroundColor: 'rgba(239, 246, 255, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  sigPadText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  textInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    fontSize: 15,
    color: Colors.text,
  },
  kindBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  kindText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  prodOpt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  prodOptActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(239, 246, 255, 0.9)',
  },
  prodOptText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  photoToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  photoToggleText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
});
