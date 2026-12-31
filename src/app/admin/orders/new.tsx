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
import { DateTimePickerField } from '@/components/DateTimePickerField';
import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { EmptyState } from '@/components/ModalSheet';
import { Badge } from '@/components/StatusBadge';
import { WarmInput } from '@/components/WarmInput';
import { WarmSwitch } from '@/components/WarmSwitch';
import { Colors, formatMXN, Radii, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';
import { createMutationUuid } from '@/services/outboxSync';
import {
  ApiClientError,
  type LocationSource,
  type QuoteResponse,
  type StockShortageDetail,
  toMoneyNumber,
} from '@/types/api';

type WizardStep = 1 | 2 | 3;
type CatalogTab = 'products' | 'packages';
type ShippingFeeMode = 'auto' | 'free' | 'custom';

function buildWindowPreset(daysFromNow: number, durationHours: number): {
  start: Date;
  end: Date;
} {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() + daysFromNow);
  startDate.setHours(14, 0, 0, 0);
  const endDate = new Date(startDate.getTime() + durationHours * 3600_000);
  return {
    start: startDate,
    end: endDate,
  };
}

export default function NewQuotePreReserveScreen() {
  const router = useRouter();
  const { products, packages, shippingZones, tenantSettings, quoteOrder, preReserveOrder } =
    useApp();

  const defaultNightFee = toMoneyNumber(tenantSettings?.defaultNightDeliveryFee ?? 0);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const activePackages = useMemo(() => packages.filter((p) => p.active), [packages]);
  const initialPreset = useMemo(() => buildWindowPreset(2, 8), []);

  // Wizard navigation state
  const [step, setStep] = useState<WizardStep>(1);
  const [catalogTab, setCatalogTab] = useState<CatalogTab>('products');
  const [catalogSearch, setCatalogSearch] = useState('');

  // Step 1: Items & Packages (start empty — zero default pre-selection!)
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [packageQuantities, setPackageQuantities] = useState<Record<string, number>>({});

  // Step 2: Schedule, Zone & Quote
  const [eventStartDate, setEventStartDate] = useState<Date>(initialPreset.start);
  const [eventEndDate, setEventEndDate] = useState<Date>(initialPreset.end);
  const [postalCode, setPostalCode] = useState(shippingZones[0]?.postalCodes[0] ?? '');
  const [neighborhood, setNeighborhood] = useState(shippingZones[0]?.neighborhoods[0] ?? '');
  const [extraKm, setExtraKm] = useState(0);
  const [hasComplexManeuver, setHasComplexManeuver] = useState(false);
  const [nightDelivery, setNightDelivery] = useState(false);
  const [shippingFeeMode, setShippingFeeMode] = useState<ShippingFeeMode>('auto');
  const [customShippingFee, setCustomShippingFee] = useState('0');
  const [useCustomManeuverFee, setUseCustomManeuverFee] = useState(false);
  const [customManeuverFee, setCustomManeuverFee] = useState('0');

  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [shortages, setShortages] = useState<StockShortageDetail[]>([]);

  // Step 3: Customer, Location & Pre-Reserve
  const [customerName, setCustomerName] = useState('');
  const [waId, setWaId] = useState('');
  const [eventAddress, setEventAddress] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [idempotencyKey] = useState(() => createMutationUuid());

  const [reserving, setReserving] = useState(false);
  const [reserveError, setReserveError] = useState<string | null>(null);

  const selectedItems = useMemo(
    () =>
      Object.entries(quantities)
        .filter(([, qty]) => qty > 0)
        .map(([productId, quantity]) => ({ productId, quantity })),
    [quantities]
  );

  const selectedPackages = useMemo(
    () =>
      Object.entries(packageQuantities)
        .filter(([, qty]) => qty > 0)
        .map(([packageId, quantity]) => ({ packageId, quantity })),
    [packageQuantities]
  );

  const totalSelectedCount = selectedItems.length + selectedPackages.length;

  const filteredProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return activeProducts;
    return activeProducts.filter((p) =>
      `${p.name} ${p.sku ?? ''} ${p.category} ${p.description ?? ''}`.toLowerCase().includes(q)
    );
  }, [activeProducts, catalogSearch]);

  const filteredPackages = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return activePackages;
    return activePackages.filter((pkg) => {
      const itemsText = pkg.components.map((c) => c.productName).join(' ');
      return `${pkg.name} ${pkg.description} ${itemsText}`.toLowerCase().includes(q);
    });
  }, [activePackages, catalogSearch]);

  const estimatedCatalogSubtotal = useMemo(() => {
    const prodSum = selectedItems.reduce((sum, it) => {
      const p = activeProducts.find((x) => x.id === it.productId);
      return sum + (p ? p.dailyPrice * it.quantity : 0);
    }, 0);
    const pkgSum = selectedPackages.reduce((sum, it) => {
      const pkg = activePackages.find((x) => x.id === it.packageId);
      return sum + (pkg ? pkg.bundlePrice * it.quantity : 0);
    }, 0);
    return prodSum + pkgSum;
  }, [selectedItems, selectedPackages, activeProducts, activePackages]);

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

  const updatePkgQty = (packageId: string, delta: number) => {
    setQuote(null);
    setShortages([]);
    setPackageQuantities((prev) => {
      const next = Math.max(0, (prev[packageId] ?? 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[packageId];
        return copy;
      }
      return { ...prev, [packageId]: next };
    });
  };

  const applyPreset = (daysFromNow: number, hours: number) => {
    const preset = buildWindowPreset(daysFromNow, hours);
    setEventStartDate(preset.start);
    setEventEndDate(preset.end);
    setQuote(null);
  };

  const handleStartDateChange = (nextStart: Date) => {
    setEventStartDate(nextStart);
    if (nextStart.getTime() >= eventEndDate.getTime()) {
      setEventEndDate(new Date(nextStart.getTime() + 8 * 3600_000));
    }
    setQuote(null);
  };

  const handleEndDateChange = (nextEnd: Date) => {
    if (nextEnd.getTime() <= eventStartDate.getTime()) {
      setEventEndDate(new Date(eventStartDate.getTime() + 2 * 3600_000));
    } else {
      setEventEndDate(nextEnd);
    }
    setQuote(null);
  };

  const resolvedShippingOverride = useMemo<number | undefined>(() => {
    if (shippingFeeMode === 'free') return 0;
    if (shippingFeeMode === 'custom') {
      const parsed = Number.parseFloat(customShippingFee);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    }
    return undefined;
  }, [shippingFeeMode, customShippingFee]);

  const resolvedManeuverOverride = useMemo<number | undefined>(() => {
    if (!useCustomManeuverFee) return undefined;
    const parsed = Number.parseFloat(customManeuverFee);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }, [useCustomManeuverFee, customManeuverFee]);

  const handleQuote = async () => {
    setQuoteError(null);
    setShortages([]);
    if (totalSelectedCount === 0) {
      setQuoteError('Selecciona al menos un artículo o paquete para cotizar.');
      return;
    }

    setQuoting(true);
    try {
      const result = await quoteOrder({
        ...(selectedItems.length > 0 ? { items: selectedItems } : {}),
        ...(selectedPackages.length > 0 ? { packages: selectedPackages } : {}),
        eventStart: eventStartDate.toISOString(),
        eventEnd: eventEndDate.toISOString(),
        postalCode: postalCode.trim() || undefined,
        neighborhood: neighborhood.trim() || undefined,
        extraKm,
        hasComplexManeuver,
        nightDelivery,
        ...(resolvedShippingOverride !== undefined
          ? { shippingFeeOverride: resolvedShippingOverride }
          : {}),
        ...(resolvedManeuverOverride !== undefined
          ? { maneuverFeeOverride: resolvedManeuverOverride }
          : {}),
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

  const detectedLocationSource: LocationSource = mapsUrl.trim() ? 'maps_link' : 'text_only';

  const handlePreReserve = async () => {
    setReserveError(null);
    setShortages([]);
    if (totalSelectedCount === 0) {
      setReserveError('Agrega artículos o paquetes antes de pre-reservar.');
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
        ...(selectedItems.length > 0 ? { items: selectedItems } : {}),
        ...(selectedPackages.length > 0 ? { packages: selectedPackages } : {}),
        eventStart: eventStartDate.toISOString(),
        eventEnd: eventEndDate.toISOString(),
        eventAddress: eventAddress.trim(),
        mapsUrl: mapsUrl.trim() || undefined,
        locationSource: detectedLocationSource,
        deliveryNotes: deliveryNotes.trim() || undefined,
        postalCode: postalCode.trim() || undefined,
        neighborhood: neighborhood.trim() || undefined,
        extraKm,
        hasComplexManeuver,
        nightDelivery,
        ...(resolvedShippingOverride !== undefined
          ? { shippingFeeOverride: resolvedShippingOverride }
          : {}),
        ...(resolvedManeuverOverride !== undefined
          ? { maneuverFeeOverride: resolvedManeuverOverride }
          : {}),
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
          keyboardShouldPersistTaps="handled"
        >
          {/* Stepper Header */}
          <GlassSurface variant="subtle" borderRadius={Radii.pill} contentStyle={styles.stepperBar}>
            {(
              [
                { num: 1 as WizardStep, label: '1. Catálogo' },
                { num: 2 as WizardStep, label: '2. Fechas' },
                { num: 3 as WizardStep, label: '3. Cliente' },
              ] as const
            ).map((s) => {
              const isCurrent = step === s.num;
              const isDone = step > s.num;
              const canJump =
                s.num === 1 || (s.num === 2 && totalSelectedCount > 0) || (s.num === 3 && totalSelectedCount > 0);
              return (
                <Pressable
                  key={s.num}
                  disabled={!canJump}
                  onPress={() => setStep(s.num)}
                  style={[
                    styles.stepPill,
                    isCurrent && styles.stepPillActive,
                    isDone && styles.stepPillDone,
                    !canJump && { opacity: 0.45 },
                  ]}
                >
                  <Text
                    style={[
                      styles.stepPillText,
                      isCurrent && styles.stepPillTextActive,
                      isDone && styles.stepPillTextDone,
                    ]}
                    numberOfLines={1}
                  >
                    {s.label}
                  </Text>
                </Pressable>
              );
            })}
          </GlassSurface>

          {/* ================= STEP 1: CATALOG (PRODUCTS & PACKAGES) ================= */}
          {step === 1 ? (
            <>
              <Card>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>1. Mobiliario y paquetes</Text>
                  <Badge
                    label={`${totalSelectedCount} seleccionado(s)`}
                    bg={totalSelectedCount > 0 ? Colors.mintSoft : Colors.primarySoft}
                    text={totalSelectedCount > 0 ? Colors.mint : Colors.lilac}
                    border={totalSelectedCount > 0 ? Colors.mintBorder : Colors.primaryBorder}
                  />
                </View>

                <WarmInput
                  leftIcon="search"
                  value={catalogSearch}
                  onChangeText={setCatalogSearch}
                  placeholder="Buscar silla, mesa, paquete, SKU..."
                  rightAdornment={
                    catalogSearch.length > 0 ? (
                      <Pressable onPress={() => setCatalogSearch('')} hitSlop={8}>
                        <Icon name="close" size={15} color={Colors.textSecondary} />
                      </Pressable>
                    ) : null
                  }
                />

                <View style={styles.subTabRow}>
                  <Pressable
                    onPress={() => setCatalogTab('products')}
                    style={[styles.subTabBtn, catalogTab === 'products' && styles.subTabBtnActive]}
                  >
                    <Text
                      style={[
                        styles.subTabText,
                        catalogTab === 'products' && styles.subTabTextActive,
                      ]}
                    >
                      Artículos ({activeProducts.length})
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setCatalogTab('packages')}
                    style={[styles.subTabBtn, catalogTab === 'packages' && styles.subTabBtnActive]}
                  >
                    <Text
                      style={[
                        styles.subTabText,
                        catalogTab === 'packages' && styles.subTabTextActive,
                      ]}
                    >
                      Paquetes ({activePackages.length})
                    </Text>
                  </Pressable>
                </View>

                {catalogTab === 'products' ? (
                  filteredProducts.length === 0 ? (
                    <EmptyState
                      icon="inventory"
                      title="Sin artículos coincidentes"
                      message="Prueba con otro término o revisa tu catálogo."
                    />
                  ) : (
                    <View style={{ gap: Spacing.sm }}>
                      {filteredProducts.map((product) => {
                        const qty = quantities[product.id] ?? 0;
                        const physicalAvail = Math.max(
                          0,
                          product.totalQty - product.damagedQty - product.missingQty
                        );
                        return (
                          <View
                            key={product.id}
                            style={[
                              styles.productRow,
                              qty > 0 && { borderColor: Colors.primaryBorder },
                            ]}
                          >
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
                  )
                ) : filteredPackages.length === 0 ? (
                  <EmptyState
                    icon="inventory"
                    title="Sin paquetes disponibles"
                    message="Crea paquetes promocionales en Inventario → Paquetes para cotizarlos aquí."
                  />
                ) : (
                  <View style={{ gap: Spacing.sm }}>
                    {filteredPackages.map((pkg) => {
                      const qty = packageQuantities[pkg.id] ?? 0;
                      const summary = pkg.components
                        .map((c) => `${c.qty}x ${c.productName}`)
                        .join(' · ');
                      return (
                        <View
                          key={pkg.id}
                          style={[
                            styles.productRow,
                            qty > 0 && { borderColor: Colors.mintBorder },
                          ]}
                        >
                          <View style={{ flex: 1, gap: 2 }}>
                            <View style={styles.pkgTitleRow}>
                              <Text style={styles.productName}>{pkg.name}</Text>
                              <Badge
                                label="PAQUETE"
                                bg={Colors.primarySoft}
                                text={Colors.lilac}
                                border={Colors.primaryBorder}
                              />
                            </View>
                            <Text style={[styles.productMeta, { color: Colors.mint }]}>
                              {formatMXN(pkg.bundlePrice)} / 24h
                            </Text>
                            {summary ? (
                              <Text style={styles.productMeta} numberOfLines={2}>
                                Incluye: {summary}
                              </Text>
                            ) : null}
                          </View>
                          <View style={styles.stepper}>
                            <Pressable
                              onPress={() => updatePkgQty(pkg.id, -1)}
                              style={styles.stepBtn}
                              accessibilityLabel={`Quitar 1 ${pkg.name}`}
                            >
                              <Icon name="minus" size={15} color={Colors.text} />
                            </Pressable>
                            <Text style={styles.stepVal}>{qty}</Text>
                            <Pressable
                              onPress={() => updatePkgQty(pkg.id, 1)}
                              style={styles.stepBtn}
                              accessibilityLabel={`Agregar 1 ${pkg.name}`}
                            >
                              <Icon name="plus" size={15} color={Colors.text} />
                            </Pressable>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </Card>

              <Card elevated>
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={styles.subLabel}>
                      {selectedPackages.length} paquete(s) · {selectedItems.length} artículo(s)
                    </Text>
                    <Text style={styles.totalVal}>
                      Est. {formatMXN(estimatedCatalogSubtotal)} / día
                    </Text>
                  </View>
                  <Button
                    label="Siguiente"
                    icon="arrowForward"
                    variant="brand"
                    pill
                    disabled={totalSelectedCount === 0}
                    onPress={() => setStep(2)}
                  />
                </View>
              </Card>
            </>
          ) : null}

          {/* ================= STEP 2: SCHEDULE, ZONE & QUOTE ================= */}
          {step === 2 ? (
            <>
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
                  <DateTimePickerField
                    containerStyle={{ flex: 1 }}
                    label="Inicio del evento"
                    modalTitle="Fecha y hora de inicio"
                    value={eventStartDate}
                    minimumDate={new Date()}
                    onChange={handleStartDateChange}
                  />
                  <DateTimePickerField
                    containerStyle={{ flex: 1 }}
                    label="Fin del evento"
                    modalTitle="Fecha y hora de fin"
                    value={eventEndDate}
                    minimumDate={eventStartDate}
                    onChange={handleEndDateChange}
                  />
                </View>

                {shippingZones.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.zoneChipRow}
                  >
                    {shippingZones.map((zone) => {
                      const selected =
                        Boolean(zone.postalCodes[0]) && postalCode === zone.postalCodes[0];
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
                          <Text
                            style={[styles.zoneChipText, selected && styles.zoneChipTextActive]}
                          >
                            {zone.name} ({formatMXN(zone.flatFee)})
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}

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
                  <Text style={styles.switchLabel}>
                    Maniobra compleja (escaleras / largo acarreo)
                  </Text>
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
                  <Text style={styles.switchLabel}>
                    Entrega o recolección nocturna (
                    {defaultNightFee > 0 ? `+${formatMXN(defaultNightFee)}` : 'sin cargo / $0'})
                  </Text>
                  <WarmSwitch
                    value={nightDelivery}
                    accessibilityLabel="Entrega o recolección nocturna"
                    onValueChange={(v) => {
                      setNightDelivery(v);
                      setQuote(null);
                    }}
                  />
                </View>

                <View style={styles.divider} />

                <View style={{ gap: Spacing.xs + 2 }}>
                  <Text style={styles.switchLabel}>Tarifa de flete en esta cotización</Text>
                  <View style={styles.subTabRow}>
                    {(
                      [
                        { key: 'auto', label: 'Automático' },
                        { key: 'free', label: 'Gratis ($0)' },
                        { key: 'custom', label: 'Personalizado' },
                      ] as const
                    ).map((opt) => {
                      const active = shippingFeeMode === opt.key;
                      return (
                        <Pressable
                          key={opt.key}
                          onPress={() => {
                            setShippingFeeMode(opt.key);
                            setQuote(null);
                          }}
                          style={[styles.subTabBtn, active && styles.subTabBtnActive]}
                        >
                          <Text style={[styles.subTabText, active && styles.subTabTextActive]}>
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {shippingFeeMode === 'custom' ? (
                    <WarmInput
                      label="Flete personalizado (MXN)"
                      keyboardType="decimal-pad"
                      value={customShippingFee}
                      onChangeText={(v) => {
                        setCustomShippingFee(v);
                        setQuote(null);
                      }}
                      placeholder="Ej. 150 o 0"
                    />
                  ) : null}
                </View>

                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Ajustar recargo de maniobra / nocturno</Text>
                  <WarmSwitch
                    value={useCustomManeuverFee}
                    accessibilityLabel="Ajustar recargo de maniobra o nocturno"
                    onValueChange={(v) => {
                      setUseCustomManeuverFee(v);
                      setQuote(null);
                    }}
                  />
                </View>

                {useCustomManeuverFee ? (
                  <WarmInput
                    label="Recargo maniobra / nocturno personalizado (MXN)"
                    keyboardType="decimal-pad"
                    value={customManeuverFee}
                    onChangeText={(v) => {
                      setCustomManeuverFee(v);
                      setQuote(null);
                    }}
                    placeholder="Ej. 0 o 200"
                  />
                ) : null}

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
                    Ventana bloqueada con margen:{' '}
                    {new Date(quote.blockedFrom).toLocaleString('es-MX')} →{' '}
                    {new Date(quote.blockedUntil).toLocaleString('es-MX')}
                  </Text>

                  {(quote.packages?.length ?? 0) > 0 ? (
                    <>
                      <View style={styles.divider} />
                      <Text style={styles.miniHeader}>PAQUETES INCLUIDOS</Text>
                      {quote.packages!.map((pkg) => (
                        <View key={pkg.packageId} style={styles.pkgQuoteBlock}>
                          <View style={styles.rowBetween}>
                            <Text style={[styles.itemLine, { fontWeight: '700' }]}>
                              {pkg.quantity}x {pkg.packageName}
                            </Text>
                            <Text style={styles.itemPrice}>{formatMXN(pkg.lineTotal)}</Text>
                          </View>
                          {pkg.items.map((pi) => (
                            <Text key={pi.productId} style={styles.pkgQuoteSub}>
                              • {pi.totalQuantity}x {pi.productName} (disp: {pi.availableQty})
                            </Text>
                          ))}
                        </View>
                      ))}
                    </>
                  ) : null}

                  {quote.items.length > 0 ? (
                    <>
                      <View style={styles.divider} />
                      <Text style={styles.miniHeader}>ARTÍCULOS SUELTOS</Text>
                      {quote.items.map((item) => (
                        <View key={item.productId} style={styles.rowBetween}>
                          <Text style={styles.itemLine}>
                            {item.requestedQty}x {item.productName} (disp: {item.availableQty})
                          </Text>
                          <Text style={styles.itemPrice}>{formatMXN(item.lineTotal)}</Text>
                        </View>
                      ))}
                    </>
                  ) : null}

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
                <Card
                  style={{ borderColor: Colors.dangerBorder, backgroundColor: Colors.dangerSoft }}
                >
                  <Text style={[styles.sectionTitle, { color: Colors.dangerDark }]}>
                    Conflictos de stock para este rango
                  </Text>
                  {shortages.map((s) => (
                    <Text key={`${s.productId}-${s.productName}`} style={styles.errorText}>
                      • {s.productName}: solicitado {s.requested}, disponible {s.available}
                    </Text>
                  ))}
                </Card>
              ) : null}

              <View style={styles.navFooterRow}>
                <View style={{ flex: 1 }}>
                  <Button
                    label="Atrás"
                    icon="arrowBack"
                    variant="secondary"
                    pill
                    fullWidth
                    onPress={() => setStep(1)}
                  />
                </View>
                <View style={{ flex: 1.5 }}>
                  <Button
                    label="Continuar a cliente"
                    icon="arrowForward"
                    variant="brand"
                    pill
                    fullWidth
                    disabled={quote !== null && !quote.allAvailable}
                    onPress={() => setStep(3)}
                  />
                </View>
              </View>
            </>
          ) : null}

          {/* ================= STEP 3: CUSTOMER, LOCATION & PRE-RESERVE ================= */}
          {step === 3 ? (
            <>
              {quote ? (
                <Card style={{ borderColor: Colors.mintBorder }}>
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={styles.subLabel}>Total cotizado ({quote.daysBilled} día/s)</Text>
                      <Text style={styles.totalVal}>{formatMXN(quote.totalAmount)}</Text>
                    </View>
                    <Badge
                      label={
                        detectedLocationSource === 'maps_link' ? 'Link Google Maps' : 'Solo texto'
                      }
                      bg={
                        detectedLocationSource === 'text_only' ? Colors.skySoft : Colors.mintSoft
                      }
                      text={detectedLocationSource === 'text_only' ? Colors.sky : Colors.mint}
                      border={
                        detectedLocationSource === 'text_only'
                          ? Colors.skyBorder
                          : Colors.mintBorder
                      }
                    />
                  </View>
                </Card>
              ) : null}

              <Card>
                <Text style={styles.sectionTitle}>3. Datos del cliente y ubicación</Text>
                <Text style={styles.helperText}>
                  Después de crear la pre-reserva podrás enviarle el resumen y enlace de ubicación por
                  WhatsApp para que confirme sus datos.
                </Text>

                <WarmInput
                  label="Nombre del cliente"
                  leftIcon="user"
                  value={customerName}
                  onChangeText={setCustomerName}
                  placeholder="Ej. Camila Velasco"
                />

                <WarmInput
                  label="WhatsApp del cliente"
                  leftIcon="phone"
                  value={waId}
                  onChangeText={setWaId}
                  keyboardType="phone-pad"
                  placeholder="Ej. 5213399887766"
                />

                <WarmInput
                  label="Dirección escrita del evento"
                  leftIcon="pin"
                  value={eventAddress}
                  onChangeText={setEventAddress}
                  placeholder="Calle, número exterior/interior, colonia"
                />

                <WarmInput
                  label="Link de Google Maps (opcional)"
                  leftIcon="directions"
                  value={mapsUrl}
                  onChangeText={setMapsUrl}
                  autoCapitalize="none"
                  placeholder="https://maps.app.goo.gl/..."
                />
                <Text style={styles.helperText}>
                  Si pegas un link de Google Maps, el sistema extraerá las coordenadas automáticamente
                  para la ruta del chofer.
                </Text>

                <WarmInput
                  label="Notas de entrega / referencias de acceso"
                  multiline
                  value={deliveryNotes}
                  onChangeText={setDeliveryNotes}
                  placeholder="Ej. Casa azul frente a la tienda, tocar timbre..."
                />

                {reserveError ? <Text style={styles.errorText}>{reserveError}</Text> : null}

                <View style={styles.navFooterRow}>
                  <View style={{ flex: 1 }}>
                    <Button
                      label="Atrás"
                      icon="arrowBack"
                      variant="secondary"
                      pill
                      fullWidth
                      onPress={() => setStep(2)}
                    />
                  </View>
                  <View style={{ flex: 1.7 }}>
                    <Button
                      label={reserving ? 'Creando...' : 'Crear Pre-Reserva'}
                      icon="checkCircle"
                      variant="success"
                      pill
                      fullWidth
                      loading={reserving}
                      disabled={reserving || (quote !== null && !quote.allAvailable)}
                      onPress={handlePreReserve}
                    />
                  </View>
                </View>
              </Card>
            </>
          ) : null}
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
  stepperBar: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
  },
  stepPill: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: Radii.pill,
    alignItems: 'center',
  },
  stepPillActive: {
    backgroundColor: Colors.primary,
  },
  stepPillDone: {
    backgroundColor: Colors.mintSoft,
  },
  stepPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  stepPillTextActive: {
    color: Colors.textInverse,
    fontWeight: '700',
  },
  stepPillTextDone: {
    color: Colors.mint,
    fontWeight: '700',
  },
  subTabRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  subTabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    alignItems: 'center',
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  subTabBtnActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.lilac,
  },
  subTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  subTabTextActive: {
    color: Colors.lilac,
    fontWeight: '700',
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
  miniHeader: {
    ...Typography.overline,
    marginBottom: 2,
  },
  helperText: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    padding: Spacing.sm + 4,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pkgTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  productName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  productMeta: {
    ...Typography.numeric,
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    minWidth: 32,
    height: 32,
    paddingHorizontal: 6,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepSmallText: {
    ...Typography.numeric,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  stepVal: {
    ...Typography.numeric,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    minWidth: 26,
    textAlign: 'center',
  },
  presetRow: {
    flexDirection: 'row',
    gap: Spacing.xs + 2,
    flexWrap: 'wrap',
  },
  presetChip: {
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Colors.skySoft,
    borderWidth: 1,
    borderColor: Colors.skyBorder,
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
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  zoneChipActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.lilac,
  },
  zoneChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  zoneChipTextActive: {
    color: Colors.lilac,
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
    lineHeight: 17,
  },
  pkgQuoteBlock: {
    gap: 2,
    paddingVertical: 2,
  },
  pkgQuoteSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    paddingLeft: 8,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
  itemLine: {
    fontSize: 13,
    color: Colors.text,
    flex: 1,
  },
  itemPrice: {
    ...Typography.numeric,
    fontSize: 13,
    fontWeight: '700',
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
    color: Colors.text,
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
    color: Colors.lilac,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.dangerDark,
  },
  navFooterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
});
