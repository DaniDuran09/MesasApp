import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/StatusBadge';
import { WarmInput } from '@/components/WarmInput';
import { WarmSwitch } from '@/components/WarmSwitch';
import { Colors, formatMXN, Radii, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';
import { createMutationUuid } from '@/services/outboxSync';
import { ApiClientError, type QuoteResponse, type StockShortageDetail } from '@/types/api';

function buildWindowPreset(daysFromNow: number, durationHours: number): {
  start: string;
  end: string;
} {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() + daysFromNow);
  startDate.setHours(14, 0, 0, 0);
  const endDate = new Date(startDate.getTime() + durationHours * 3600_000);
  return {
    start: startDate.toISOString().slice(0, 16),
    end: endDate.toISOString().slice(0, 16),
  };
}

function toIsoString(value: string): string {
  const trimmed = value.trim();
  const parsed = new Date(trimmed.length === 16 ? `${trimmed}:00` : trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }
  return parsed.toISOString();
}

export default function NewQuotePreReserveScreen() {
  const router = useRouter();
  const { products, shippingZones, quoteOrder, preReserveOrder } = useApp();

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const initialPreset = useMemo(() => buildWindowPreset(2, 8), []);

  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const first = activeProducts[0];
    return first ? { [first.id]: 10 } : {};
  });
  const [eventStartInput, setEventStartInput] = useState(initialPreset.start);
  const [eventEndInput, setEventEndInput] = useState(initialPreset.end);
  const [postalCode, setPostalCode] = useState(shippingZones[0]?.postalCodes[0] ?? '44100');
  const [neighborhood, setNeighborhood] = useState(
    shippingZones[0]?.neighborhoods[0] ?? 'Americana'
  );
  const [extraKm, setExtraKm] = useState(0);
  const [hasComplexManeuver, setHasComplexManeuver] = useState(false);
  const [nightDelivery, setNightDelivery] = useState(false);

  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [waId, setWaId] = useState('');
  const [eventAddress, setEventAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [idempotencyKey] = useState(() => createMutationUuid());

  const [reserving, setReserving] = useState(false);
  const [reserveError, setReserveError] = useState<string | null>(null);
  const [shortages, setShortages] = useState<StockShortageDetail[]>([]);

  const selectedItems = useMemo(
    () =>
      Object.entries(quantities)
        .filter(([, qty]) => qty > 0)
        .map(([productId, quantity]) => ({ productId, quantity })),
    [quantities]
  );

  const updateQty = (productId: string, delta: number) => {
    setQuote(null);
    setShortages([]);
    setQuantities((prev) => {
      const next = Math.max(0, (prev[productId] ?? 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  };

  const applyPreset = (daysFromNow: number, hours: number) => {
    const preset = buildWindowPreset(daysFromNow, hours);
    setEventStartInput(preset.start);
    setEventEndInput(preset.end);
    setQuote(null);
  };

  const handleQuote = async () => {
    setQuoteError(null);
    setShortages([]);
    if (selectedItems.length === 0) {
      setQuoteError('Selecciona al menos un artículo para cotizar.');
      return;
    }

    setQuoting(true);
    try {
      const result = await quoteOrder({
        items: selectedItems,
        eventStart: toIsoString(eventStartInput),
        eventEnd: toIsoString(eventEndInput),
        postalCode: postalCode.trim() || undefined,
        neighborhood: neighborhood.trim() || undefined,
        extraKm,
        hasComplexManeuver,
        nightDelivery,
      });
      setQuote(result);
      if (result.shortages?.length) {
        setShortages(result.shortages);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setQuoteError(`${err.message} (${err.code})`);
      } else {
        setQuoteError('No se pudo calcular la cotización.');
      }
    } finally {
      setQuoting(false);
    }
  };

  const handlePreReserve = async () => {
    setReserveError(null);
    setShortages([]);
    if (selectedItems.length === 0) {
      setReserveError('Agrega artículos antes de pre-reservar.');
      return;
    }
    if (!customerName.trim() || !eventAddress.trim()) {
      setReserveError('Nombre del cliente y dirección del evento son obligatorios.');
      return;
    }

    setReserving(true);
    try {
      const created = await preReserveOrder({
        waId: waId.trim() || '5213300000000',
        customerName: customerName.trim(),
        items: selectedItems,
        eventStart: toIsoString(eventStartInput),
        eventEnd: toIsoString(eventEndInput),
        eventAddress: eventAddress.trim(),
        deliveryNotes: deliveryNotes.trim() || undefined,
        postalCode: postalCode.trim() || undefined,
        neighborhood: neighborhood.trim() || undefined,
        extraKm,
        hasComplexManeuver,
        nightDelivery,
        quoteId: quote?.quoteId,
        idempotencyKey,
      });
      router.replace(`/admin/orders/${created.id}`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setReserveError(`${err.message} (${err.code})`);
        if (err.code === 'INSUFFICIENT_STOCK' && Array.isArray(err.details)) {
          setShortages(err.details as StockShortageDetail[]);
        }
      } else {
        setReserveError('No se pudo registrar la pre-reserva.');
      }
    } finally {
      setReserving(false);
    }
  };

  return (
    <AmbientBackground>
      <View style={{ flex: 1 }}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Step 1: Select Products */}
          <Card>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>1. Mobiliario a cotizar</Text>
              <Badge
                label={`${selectedItems.length} artículo(s)`}
                bg={Colors.primarySoft}
                text={Colors.lilac}
                border={Colors.primaryBorder}
              />
            </View>

            <View style={{ gap: Spacing.sm }}>
              {activeProducts.map((product) => {
                const qty = quantities[product.id] ?? 0;
                const physicalAvail = Math.max(
                  0,
                  product.totalQty - product.damagedQty - product.missingQty
                );
                return (
                  <View key={product.id} style={styles.productRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.productName}>{product.name}</Text>
                      <Text style={styles.productMeta}>
                        {formatMXN(product.dailyPrice)}/día · Disp. física: {physicalAvail}
                      </Text>
                    </View>
                    <View style={styles.stepper}>
                      <Pressable
                        onPress={() => updateQty(product.id, -5)}
                        style={styles.stepBtn}
                        accessibilityLabel={`Quitar 5 ${product.name}`}
                      >
                        <Text style={styles.stepSmallText}>-5</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => updateQty(product.id, -1)}
                        style={styles.stepBtn}
                        accessibilityLabel={`Quitar 1 ${product.name}`}
                      >
                        <Icon name="minus" size={15} color={Colors.text} />
                      </Pressable>
                      <Text style={styles.stepVal}>{qty}</Text>
                      <Pressable
                        onPress={() => updateQty(product.id, 1)}
                        style={styles.stepBtn}
                        accessibilityLabel={`Agregar 1 ${product.name}`}
                      >
                        <Icon name="plus" size={15} color={Colors.text} />
                      </Pressable>
                      <Pressable
                        onPress={() => updateQty(product.id, 10)}
                        style={styles.stepBtn}
                        accessibilityLabel={`Agregar 10 ${product.name}`}
                      >
                        <Text style={styles.stepSmallText}>+10</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          </Card>

          {/* Step 2: Schedule & Zone */}
          <Card>
            <Text style={styles.sectionTitle}>2. Fechas, zona y maniobra</Text>

            <View style={styles.presetRow}>
              <Pressable onPress={() => applyPreset(1, 8)} style={styles.presetChip}>
                <Text style={styles.presetText}>Mañana · 8h</Text>
              </Pressable>
              <Pressable onPress={() => applyPreset(3, 24)} style={styles.presetChip}>
                <Text style={styles.presetText}>+3 días · 24h</Text>
              </Pressable>
              <Pressable onPress={() => applyPreset(5, 48)} style={styles.presetChip}>
                <Text style={styles.presetText}>Evento 2 días</Text>
              </Pressable>
            </View>

            <View style={styles.twoCol}>
              <WarmInput
                containerStyle={{ flex: 1 }}
                label="Inicio (ISO)"
                value={eventStartInput}
                onChangeText={(v) => {
                  setEventStartInput(v);
                  setQuote(null);
                }}
                placeholder="2026-12-30T14:00"
              />
              <WarmInput
                containerStyle={{ flex: 1 }}
                label="Fin (ISO)"
                value={eventEndInput}
                onChangeText={(v) => {
                  setEventEndInput(v);
                  setQuote(null);
                }}
                placeholder="2026-12-30T22:00"
              />
            </View>

            {/* Zone Quick Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.zoneChipRow}
            >
              {shippingZones.map((zone) => {
                const selected = postalCode === zone.postalCodes[0];
                return (
                  <Pressable
                    key={zone.id}
                    onPress={() => {
                      setPostalCode(zone.postalCodes[0] ?? '');
                      setNeighborhood(zone.neighborhoods[0] ?? '');
                      setQuote(null);
                    }}
                    style={[styles.zoneChip, selected && styles.zoneChipActive]}
                  >
                    <Text style={[styles.zoneChipText, selected && styles.zoneChipTextActive]}>
                      {zone.name} ({formatMXN(zone.flatFee)})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.twoCol}>
              <WarmInput
                containerStyle={{ flex: 1 }}
                label="Código Postal"
                value={postalCode}
                onChangeText={(v) => {
                  setPostalCode(v);
                  setQuote(null);
                }}
                placeholder="44100"
                keyboardType="number-pad"
              />
              <WarmInput
                containerStyle={{ flex: 1.5 }}
                label="Colonia / Zona"
                value={neighborhood}
                onChangeText={(v) => {
                  setNeighborhood(v);
                  setQuote(null);
                }}
                placeholder="Americana"
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Km adicionales fuera de zona</Text>
              <View style={styles.stepper}>
                <Pressable
                  onPress={() => {
                    setExtraKm((k) => Math.max(0, k - 1));
                    setQuote(null);
                  }}
                  style={styles.stepBtn}
                >
                  <Icon name="minus" size={15} color={Colors.text} />
                </Pressable>
                <Text style={styles.stepVal}>{extraKm}</Text>
                <Pressable
                  onPress={() => {
                    setExtraKm((k) => k + 1);
                    setQuote(null);
                  }}
                  style={styles.stepBtn}
                >
                  <Icon name="plus" size={15} color={Colors.text} />
                </Pressable>
              </View>
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Maniobra compleja (escaleras / largo acarreo)</Text>
              <WarmSwitch
                value={hasComplexManeuver}
                accessibilityLabel="Maniobra compleja"
                onValueChange={(v) => {
                  setHasComplexManeuver(v);
                  setQuote(null);
                }}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Entrega o recolección nocturna (+$250)</Text>
              <WarmSwitch
                value={nightDelivery}
                accessibilityLabel="Entrega o recolección nocturna"
                onValueChange={(v) => {
                  setNightDelivery(v);
                  setQuote(null);
                }}
              />
            </View>

            {quoteError ? <Text style={styles.errorText}>{quoteError}</Text> : null}

            <Button
              label={quoting ? 'Calculando disponibilidad...' : 'Calcular cotización'}
              icon="orders"
              variant="brand"
              pill
              size="lg"
              fullWidth
              loading={quoting}
              disabled={quoting}
              onPress={handleQuote}
            />
          </Card>

          {/* Quote Result */}
          {quote ? (
            <Card
              elevated
              style={{
                borderColor: quote.allAvailable ? Colors.mintBorder : Colors.dangerBorder,
              }}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Cotización #{quote.quoteId.slice(-6)}</Text>
                <Badge
                  label={quote.allAvailable ? 'Disponible' : 'Stock insuficiente'}
                  bg={quote.allAvailable ? Colors.mintSoft : Colors.dangerSoft}
                  text={quote.allAvailable ? Colors.mint : Colors.dangerDark}
                  border={quote.allAvailable ? Colors.mintBorder : Colors.dangerBorder}
                />
              </View>

              <Text style={styles.quoteMeta}>
                Zona: {quote.zoneName ?? 'General'} · {quote.daysBilled} día(s) cobrado(s)
              </Text>
              <Text style={styles.quoteMeta}>
                Ventana bloqueada con buffer: {new Date(quote.blockedFrom).toLocaleString('es-MX')} →{' '}
                {new Date(quote.blockedUntil).toLocaleString('es-MX')}
              </Text>

              <View style={styles.divider} />

              {quote.items.map((item) => (
                <View key={item.productId} style={styles.rowBetween}>
                  <Text style={styles.itemLine}>
                    {item.requestedQty}x {item.productName} (disp: {item.availableQty})
                  </Text>
                  <Text style={styles.itemPrice}>{formatMXN(item.lineTotal)}</Text>
                </View>
              ))}

              <View style={styles.divider} />

              <View style={styles.rowBetween}>
                <Text style={styles.subLabel}>Subtotal mobiliario</Text>
                <Text style={styles.subVal}>{formatMXN(quote.subtotalAmount)}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={styles.subLabel}>Flete ({quote.zoneName ?? 'zona'})</Text>
                <Text style={styles.subVal}>{formatMXN(quote.shippingFee)}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={styles.subLabel}>Maniobras / nocturno</Text>
                <Text style={styles.subVal}>{formatMXN(quote.maneuverFee)}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={styles.totalLabel}>Total estimado</Text>
                <Text style={styles.totalVal}>{formatMXN(quote.totalAmount)}</Text>
              </View>
            </Card>
          ) : null}

          {shortages.length > 0 ? (
            <Card style={{ borderColor: Colors.dangerBorder, backgroundColor: Colors.dangerSoft }}>
              <Text style={[styles.sectionTitle, { color: Colors.dangerDark }]}>
                Conflictos de stock para este rango
              </Text>
              {shortages.map((s) => (
                <Text key={s.productId} style={styles.errorText}>
                  • {s.productName}: solicitado {s.requested}, disponible {s.available}
                </Text>
              ))}
            </Card>
          ) : null}

          {/* Step 3: Customer & Pre-Reserve */}
          <Card>
            <Text style={styles.sectionTitle}>3. Datos del cliente y pre-reserva</Text>
            <Text style={styles.helperText}>
              Genera una pre-reserva con expiración automática e idempotencyKey única.
            </Text>

            <WarmInput
              label="Nombre del cliente"
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="Ej. Camila Velasco"
            />

            <WarmInput
              label="WhatsApp / waId"
              value={waId}
              onChangeText={setWaId}
              keyboardType="phone-pad"
              placeholder="Ej. 5213399887766"
            />

            <WarmInput
              label="Dirección del evento"
              value={eventAddress}
              onChangeText={setEventAddress}
              placeholder="Calle, número exterior/interior, colonia"
            />

            <WarmInput
              label="Notas de entrega / acceso"
              multiline
              value={deliveryNotes}
              onChangeText={setDeliveryNotes}
              placeholder="Horario recepción, caseta o piso..."
            />

            {reserveError ? <Text style={styles.errorText}>{reserveError}</Text> : null}

            <Button
              label={reserving ? 'Creando pre-reserva...' : 'Crear Pre-Reserva'}
              icon="checkCircle"
              variant="success"
              pill
              size="lg"
              fullWidth
              loading={reserving}
              disabled={reserving || (quote !== null && !quote.allAvailable)}
              onPress={handlePreReserve}
            />
          </Card>
        </ScrollView>
      </View>
    </AmbientBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxxl * 1.4,
    gap: Spacing.md + 2,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.sectionTitle,
  },
  helperText: {
    ...Typography.caption,
    lineHeight: 18,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    padding: Spacing.sm + 4,
  },
  productName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  productMeta: {
    ...Typography.numeric,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stepBtn: {
    minWidth: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  stepSmallText: {
    ...Typography.numeric,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.lilac,
  },
  stepVal: {
    ...Typography.numeric,
    minWidth: 24,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs + 2,
  },
  presetChip: {
    backgroundColor: Colors.skySoft,
    borderColor: Colors.skyBorder,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.sky,
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  zoneChipRow: {
    gap: Spacing.xs + 2,
    paddingVertical: 2,
  },
  zoneChip: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  zoneChipActive: {
    backgroundColor: '#F7F7F8',
    borderColor: '#F7F7F8',
  },
  zoneChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  zoneChipTextActive: {
    color: '#0A0A0A',
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  switchLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  quoteMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: 4,
  },
  itemLine: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
  },
  itemPrice: {
    ...Typography.numeric,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  subLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  subVal: {
    ...Typography.numeric,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  totalVal: {
    ...Typography.numeric,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.mint,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.dangerDark,
    lineHeight: 18,
  },
});
