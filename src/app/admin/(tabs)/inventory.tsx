import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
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
import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { EmptyState, ModalSheet } from '@/components/ModalSheet';
import { Badge } from '@/components/StatusBadge';
import { WarmInput } from '@/components/WarmInput';
import { WarmSwitch } from '@/components/WarmSwitch';
import { Colors, formatMXN, Radii, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';
import type { UIPackage, UIProduct } from '@/services/mappers';
import { captureAndCompressPhoto, uploadToPresignedUrl } from '@/services/mediaService';
import { storageApi } from '@/services/endpoints';
import { ApiClientError, type InventoryLogType, type PackageItemInput } from '@/types/api';

type SectionTab = 'products' | 'packages' | 'logs';

const CATEGORIES = ['Todos', 'Sillas', 'Mesas', 'Mantelería', 'Accesorios', 'Toldos'];

const ADJUST_TYPES: {
  type: InventoryLogType;
  label: string;
  desc: string;
  color: string;
  bg: string;
  border: string;
}[] = [
  {
    type: 'broken',
    label: 'Dañado / Roto',
    desc: 'Aumenta damagedQty',
    color: Colors.coralWarm,
    bg: Colors.coralSoft,
    border: Colors.coralBorder,
  },
  {
    type: 'lost',
    label: 'Extraviado',
    desc: 'Aumenta missingQty',
    color: Colors.dangerDark,
    bg: Colors.dangerSoft,
    border: Colors.dangerBorder,
  },
  {
    type: 'restocked',
    label: 'Reabastecer',
    desc: 'Suma a totalStock',
    color: Colors.lilac,
    bg: Colors.primarySoft,
    border: Colors.primaryBorder,
  },
  {
    type: 'repaired',
    label: 'Reparado',
    desc: 'Resta de damagedQty',
    color: Colors.mint,
    bg: Colors.mintSoft,
    border: Colors.mintBorder,
  },
];

export default function AdminInventoryScreen() {
  const router = useRouter();
  const { productId: paramProductId, packageId: paramPackageId, q: paramQuery, tab: paramTab } =
    useLocalSearchParams<{
      productId?: string;
      packageId?: string;
      q?: string;
      tab?: string;
    }>();
  const {
    products,
    packages,
    inventoryLogs,
    isOnline,
    refreshProducts,
    createCatalogProduct,
    updateCatalogProduct,
    refreshPackages,
    createCatalogPackage,
    updateCatalogPackage,
    adjustInventory,
  } = useApp();

  const [tab, setTab] = useState<SectionTab>('products');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [includeInactive, setIncludeInactive] = useState(true);

  const [pkgSearch, setPkgSearch] = useState('');
  const [pkgIncludeInactive, setPkgIncludeInactive] = useState(true);
  const [togglingPkgId, setTogglingPkgId] = useState<string | null>(null);
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<UIPackage | null>(null);
  const [pkgName, setPkgName] = useState('');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgPrice, setPkgPrice] = useState('');
  const [pkgActive, setPkgActive] = useState(true);
  const [pkgItems, setPkgItems] = useState<PackageItemInput[]>([]);
  const [savingPkg, setSavingPkg] = useState(false);
  const [pkgError, setPkgError] = useState<string | null>(null);

  const [adjustProduct, setAdjustProduct] = useState<UIProduct | null>(null);
  const [adjustType, setAdjustType] = useState<InventoryLogType>('broken');
  const [adjustQty, setAdjustQty] = useState(1);
  const [adjustNotes, setAdjustNotes] = useState('');
  const [adjustFileKey, setAdjustFileKey] = useState<string | undefined>(undefined);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [adjustSaving, setAdjustSaving] = useState(false);
  const [adjustError, setAdjustError] = useState<string | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<UIProduct | null>(null);
  const [formName, setFormName] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formCategory, setFormCategory] = useState('Sillas');
  const [formDesc, setFormDesc] = useState('');
  const [formQty, setFormQty] = useState('50');
  const [formPrice, setFormPrice] = useState('45');
  const [formExtraPrice, setFormExtraPrice] = useState('25');
  const [formBufferHours, setFormBufferHours] = useState('4');
  const [showBufferHelp, setShowBufferHelp] = useState(false);
  const [formActive, setFormActive] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productError, setProductError] = useState<string | null>(null);

  const filteredProducts = products.filter((p) => {
    if (!includeInactive && !p.active) return false;
    if (selectedCategory !== 'Todos' && p.category.toLowerCase() !== selectedCategory.toLowerCase()) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${p.name} ${p.sku ?? ''} ${p.category} ${p.description ?? ''}`
      .toLowerCase()
      .includes(q);
  });

  const activeProducts = products.filter((p) => p.active);

  const filteredPackages = packages.filter((pkg) => {
    if (!pkgIncludeInactive && !pkg.active) return false;
    const q = pkgSearch.trim().toLowerCase();
    if (!q) return true;
    const itemsText = pkg.components.map((c) => c.productName).join(' ');
    return `${pkg.name} ${pkg.description} ${itemsText}`.toLowerCase().includes(q);
  });

  const handleApplyPackageFilter = async (nextSearch: string, nextInactive: boolean) => {
    setPkgSearch(nextSearch);
    setPkgIncludeInactive(nextInactive);
    try {
      await refreshPackages({
        search: nextSearch.trim() || undefined,
        includeInactive: nextInactive,
      });
    } catch {
      // Keep local filter even if live query fails
    }
  };

  const openCreatePackageModal = () => {
    setEditingPackage(null);
    setPkgName('');
    setPkgDesc('');
    setPkgPrice('');
    setPkgActive(true);
    setPkgItems([]);
    setPkgError(null);
    setPkgModalOpen(true);
  };

  const openEditPackageModal = (pkg: UIPackage) => {
    setEditingPackage(pkg);
    setPkgName(pkg.name);
    setPkgDesc(pkg.description);
    setPkgPrice(String(pkg.bundlePrice));
    setPkgActive(pkg.active);
    setPkgItems(
      pkg.components.map((c) => ({
        productId: c.productId,
        quantity: c.qty,
      }))
    );
    setPkgError(null);
    setPkgModalOpen(true);
  };

  const handleAddProductToPackage = (productId: string) => {
    setPkgItems((prev) => {
      if (prev.some((it) => it.productId === productId)) return prev;
      return [...prev, { productId, quantity: 1 }];
    });
    setPkgError(null);
  };

  const handleUpdatePackageItemQty = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setPkgItems((prev) => prev.filter((it) => it.productId !== productId));
      return;
    }
    setPkgItems((prev) =>
      prev.map((it) => (it.productId === productId ? { ...it, quantity: nextQty } : it))
    );
  };

  const handleRemovePackageItem = (productId: string) => {
    setPkgItems((prev) => prev.filter((it) => it.productId !== productId));
  };

  const handleSavePackage = async () => {
    const trimmedName = pkgName.trim();
    const parsedPrice = Number.parseFloat(pkgPrice);
    if (!trimmedName) {
      setPkgError('El nombre del paquete es obligatorio.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setPkgError('Ingresa un precio por 24h mayor a 0.');
      return;
    }
    if (pkgItems.length === 0) {
      setPkgError('Agrega al menos un producto activo al paquete.');
      return;
    }
    const uniqueIds = new Set(pkgItems.map((it) => it.productId));
    if (uniqueIds.size !== pkgItems.length) {
      setPkgError('No puedes repetir el mismo producto dentro del paquete.');
      return;
    }

    setSavingPkg(true);
    setPkgError(null);
    try {
      if (editingPackage) {
        await updateCatalogPackage(editingPackage.id, {
          name: trimmedName,
          description: pkgDesc.trim() || null,
          dailyPrice: parsedPrice,
          active: pkgActive,
          items: pkgItems,
        });
      } else {
        await createCatalogPackage({
          name: trimmedName,
          description: pkgDesc.trim() || undefined,
          dailyPrice: parsedPrice,
          items: pkgItems,
        });
      }
      setPkgModalOpen(false);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code === 'DUPLICATE_PACKAGE_ITEM') {
          setPkgError('Hay productos repetidos en el paquete. Elimina los duplicados.');
        } else if (err.code === 'PACKAGE_NOT_FOUND') {
          setPkgError('El paquete ya no existe. Actualiza la lista.');
        } else {
          setPkgError(err.message);
        }
      } else {
        setPkgError('No se pudo guardar el paquete.');
      }
    } finally {
      setSavingPkg(false);
    }
  };

  const handleTogglePackageActive = async (pkg: UIPackage) => {
    setTogglingPkgId(pkg.id);
    try {
      await updateCatalogPackage(pkg.id, { active: !pkg.active });
    } catch {
      // Ignore transient error; user can retry
    } finally {
      setTogglingPkgId(null);
    }
  };

  const availableProductsForPackage = activeProducts.filter(
    (p) => !pkgItems.some((it) => it.productId === p.id)
  );

  const packageItemsRetailTotal = pkgItems.reduce((sum, it) => {
    const prod = products.find((p) => p.id === it.productId);
    return sum + (prod ? prod.dailyPrice * it.quantity : 0);
  }, 0);

  const handleApplyServerFilter = async (nextCategory: string, nextInactive: boolean) => {
    setSelectedCategory(nextCategory);
    setIncludeInactive(nextInactive);
    try {
      await refreshProducts({
        category: nextCategory === 'Todos' ? undefined : nextCategory,
        search: search.trim() || undefined,
        includeInactive: nextInactive,
      });
    } catch {
      // Keep local filter even if live query fails
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormName('');
    setFormSku('');
    setFormCategory('Sillas');
    setFormDesc('');
    setFormQty('50');
    setFormPrice('45');
    setFormExtraPrice('25');
    setFormBufferHours('4');
    setShowBufferHelp(false);
    setFormActive(true);
    setProductError(null);
    setProductModalOpen(true);
  };

  const openEditModal = (product: UIProduct) => {
    setEditingProduct(product);
    setFormName(product.name);
    setFormSku(product.sku ?? '');
    setFormCategory(product.category);
    setFormDesc(product.description ?? '');
    setFormQty(String(product.totalQty));
    setFormPrice(String(product.dailyPrice));
    setFormExtraPrice(
      product.extraDayRate !== null && product.extraDayRate !== undefined
        ? String(product.extraDayRate)
        : ''
    );
    setFormBufferHours(String(product.bufferHours));
    setShowBufferHelp(false);
    setFormActive(product.active);
    setProductError(null);
    setProductModalOpen(true);
  };

  // Handle deep-link / Quick Search selection from FloatingTabBar
  useEffect(() => {
    if (!paramProductId && !paramPackageId && !paramQuery && !paramTab) return;

    const timer = setTimeout(() => {
      if (paramTab === 'packages' || paramPackageId) {
        setTab('packages');
        if (paramQuery) setPkgSearch(paramQuery);
        setPkgIncludeInactive(true);
        if (paramPackageId) {
          const foundPkg = packages.find((p) => p.id === paramPackageId);
          if (foundPkg) {
            setEditingPackage(foundPkg);
            setPkgName(foundPkg.name);
            setPkgDesc(foundPkg.description);
            setPkgPrice(String(foundPkg.bundlePrice));
            setPkgActive(foundPkg.active);
            setPkgItems(
              foundPkg.components.map((c) => ({ productId: c.productId, quantity: c.qty }))
            );
            setPkgError(null);
            setPkgModalOpen(true);
          }
        }
      } else if (paramProductId || paramQuery) {
        setTab('products');
        setSelectedCategory('Todos');
        setIncludeInactive(true);
        if (paramQuery) setSearch(paramQuery);
        if (paramProductId) {
          const foundProd = products.find((p) => p.id === paramProductId);
          if (foundProd) {
            openEditModal(foundProd);
          }
        }
      }

      router.setParams({
        productId: undefined,
        packageId: undefined,
        q: undefined,
        tab: undefined,
      });
    }, 0);

    return () => clearTimeout(timer);
    // Only react when incoming route search params change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramProductId, paramPackageId, paramQuery, paramTab]);

  const handleSaveProduct = async () => {
    if (!formName.trim()) {
      setProductError('El nombre del artículo es obligatorio.');
      return;
    }
    setSavingProduct(true);
    setProductError(null);
    const qty = Math.max(0, Number.parseInt(formQty, 10) || 0);
    const price = Math.max(0, Number.parseFloat(formPrice) || 0);
    const extraRate = formExtraPrice.trim()
      ? Math.max(0, Number.parseFloat(formExtraPrice) || 0)
      : undefined;
    const parsedBuffer = Number.parseInt(formBufferHours, 10);
    const bufferHours = Number.isNaN(parsedBuffer) ? 4 : Math.max(0, parsedBuffer);

    try {
      if (editingProduct) {
        await updateCatalogProduct(editingProduct.id, {
          name: formName.trim(),
          sku: formSku.trim() || null,
          category: formCategory.trim() || 'Sillas',
          description: formDesc.trim() || null,
          totalStock: qty,
          dailyPrice: price,
          extraDayRate: extraRate ?? null,
          bufferHours,
          active: formActive,
        });
      } else {
        await createCatalogProduct({
          name: formName.trim(),
          sku: formSku.trim() || undefined,
          category: formCategory.trim() || 'Sillas',
          description: formDesc.trim() || undefined,
          totalStock: qty,
          dailyPrice: price,
          extraDayRate: extraRate,
          bufferHours,
          active: formActive,
        });
      }
      setProductModalOpen(false);
    } catch (err) {
      setProductError(
        err instanceof ApiClientError ? err.message : 'No se pudo guardar el artículo.'
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const openAdjustModal = (product: UIProduct) => {
    setAdjustProduct(product);
    setAdjustType('broken');
    setAdjustQty(1);
    setAdjustNotes('');
    setAdjustFileKey(undefined);
    setAdjustError(null);
  };

  const handleCaptureAdjustPhoto = async () => {
    setUploadingPhoto(true);
    setAdjustError(null);
    try {
      const captured = await captureAndCompressPhoto('library');
      if (!captured) return;
      if (isOnline) {
        const ticket = await storageApi.getUploadUrl(captured.mimeType);
        await uploadToPresignedUrl(ticket.uploadUrl, captured.uri, captured.mimeType);
        setAdjustFileKey(ticket.fileKey);
      } else {
        setAdjustFileKey(`local://${captured.fileName}`);
      }
    } catch (err) {
      setAdjustError(
        err instanceof ApiClientError ? err.message : 'No se pudo adjuntar la fotografía.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmitAdjust = async () => {
    if (!adjustProduct) return;
    if (adjustQty <= 0) {
      setAdjustError('La cantidad debe ser mayor a 0.');
      return;
    }
    setAdjustSaving(true);
    setAdjustError(null);
    try {
      await adjustInventory({
        productId: adjustProduct.id,
        type: adjustType,
        quantity: adjustQty,
        notes: adjustNotes.trim() || undefined,
        evidenceFileKey: adjustFileKey,
      });
      setAdjustProduct(null);
    } catch (err) {
      setAdjustError(
        err instanceof ApiClientError ? err.message : 'No se pudo aplicar el ajuste.'
      );
    } finally {
      setAdjustSaving(false);
    }
  };

  const liveAdjustProduct = adjustProduct
    ? products.find((p) => p.id === adjustProduct.id) ?? adjustProduct
    : null;

  return (
    <AmbientBackground>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Inventario y Catálogo</Text>
              <Text style={styles.subtitle}>Disponibilidad en vivo, paquetes y mermas</Text>
            </View>
            <Button
              label={tab === 'packages' ? 'Nuevo paquete' : 'Nuevo'}
              icon="plus"
              variant="brand"
              pill
              size="sm"
              onPress={tab === 'packages' ? openCreatePackageModal : openCreateModal}
            />
          </View>

          {/* Frosted Glass Segmented Control */}
          <GlassSurface variant="subtle" borderRadius={Radii.pill} contentStyle={styles.segmentWrap}>
            {(
              [
                { key: 'products', label: 'Artículos' },
                { key: 'packages', label: 'Paquetes' },
                { key: 'logs', label: 'Mermas' },
              ] as const
            ).map((s) => {
              const active = tab === s.key;
              return (
                <Pressable
                  key={s.key}
                  onPress={() => setTab(s.key)}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {s.label}
                  </Text>
                </Pressable>
              );
            })}
          </GlassSurface>

          {/* Tab 1: Products */}
          {tab === 'products' ? (
            <View style={styles.list}>
              <WarmInput
                leftIcon="search"
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar silla, mesa, mantel, SKU..."
                rightAdornment={
                  search.length > 0 ? (
                    <Pressable onPress={() => setSearch('')} hitSlop={8}>
                      <Icon name="close" size={15} color={Colors.textSecondary} />
                    </Pressable>
                  ) : null
                }
              />

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => void handleApplyServerFilter(cat, includeInactive)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Incluir artículos inactivos</Text>
                <WarmSwitch
                  value={includeInactive}
                  accessibilityLabel="Incluir artículos inactivos"
                  onValueChange={(v) => void handleApplyServerFilter(selectedCategory, v)}
                />
              </View>

              {filteredProducts.length === 0 ? (
                <EmptyState
                  icon="inventory"
                  title="Sin artículos coincidentes"
                  message="Prueba con otra búsqueda o activa el catálogo completo."
                />
              ) : (
                filteredProducts.map((p) => {
                  const available = Math.max(0, p.totalQty - p.damagedQty - p.missingQty);
                  return (
                    <Card key={p.id} style={!p.active ? { opacity: 0.68 } : undefined}>
                      <View style={styles.cardTop}>
                        <View style={{ flex: 1 }}>
                          <View style={styles.nameRow}>
                            <Text style={styles.productName}>{p.name}</Text>
                            {!p.active ? (
                              <Badge
                                label="Inactivo"
                                bg={Colors.surfaceSecondary}
                                text={Colors.textSecondary}
                                border={Colors.border}
                              />
                            ) : null}
                          </View>
                          <Text style={styles.productMeta}>
                            {p.category} · {p.sku ? `SKU ${p.sku}` : p.model} · Margen{' '}
                            {p.bufferHours}h
                          </Text>
                        </View>
                        <View style={styles.priceBadge}>
                          <Text style={styles.priceText}>{formatMXN(p.dailyPrice)}</Text>
                          <Text style={styles.priceSub}>
                            {p.extraDayRate ? `Extra ${formatMXN(p.extraDayRate)}` : 'por 24h'}
                          </Text>
                        </View>
                      </View>

                      {/* 4 Clear Stock Pills: Total, Disponible, Dañado (Coral), Faltante */}
                      <View style={styles.stockGrid}>
                        <View style={styles.stockPill}>
                          <Text style={styles.stockVal}>{p.totalQty}</Text>
                          <Text style={styles.stockLabel}>Total</Text>
                        </View>
                        <View
                          style={[
                            styles.stockPill,
                            { backgroundColor: Colors.mintSoft, borderColor: Colors.mintBorder },
                          ]}
                        >
                          <Text style={[styles.stockVal, { color: Colors.mint }]}>
                            {available}
                          </Text>
                          <Text style={[styles.stockLabel, { color: Colors.mint }]}>Disponible</Text>
                        </View>
                        <View
                          style={[
                            styles.stockPill,
                            p.damagedQty > 0 && {
                              backgroundColor: Colors.coralSoft,
                              borderColor: Colors.coralBorder,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.stockVal,
                              { color: p.damagedQty > 0 ? Colors.coralWarm : Colors.text },
                            ]}
                          >
                            {p.damagedQty}
                          </Text>
                          <Text
                            style={[
                              styles.stockLabel,
                              { color: p.damagedQty > 0 ? Colors.coralWarm : Colors.textSecondary },
                            ]}
                          >
                            Dañado
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.stockPill,
                            p.missingQty > 0 && {
                              backgroundColor: Colors.dangerSoft,
                              borderColor: Colors.dangerBorder,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.stockVal,
                              { color: p.missingQty > 0 ? Colors.dangerDark : Colors.text },
                            ]}
                          >
                            {p.missingQty}
                          </Text>
                          <Text
                            style={[
                              styles.stockLabel,
                              { color: p.missingQty > 0 ? Colors.dangerDark : Colors.textSecondary },
                            ]}
                          >
                            Faltante
                          </Text>
                        </View>
                      </View>

                      <View style={styles.cardActions}>
                        <View style={{ flex: 1 }}>
                          <Button
                            label="Editar"
                            icon="edit"
                            variant="secondary"
                            pill
                            size="sm"
                            fullWidth
                            onPress={() => openEditModal(p)}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Button
                            label="Ajustar stock"
                            icon="wrench"
                            variant="primary"
                            pill
                            size="sm"
                            fullWidth
                            onPress={() => openAdjustModal(p)}
                          />
                        </View>
                      </View>
                    </Card>
                  );
                })
              )}
            </View>
          ) : null}

          {/* Tab 2: Packages */}
          {tab === 'packages' ? (
            <View style={styles.list}>
              <WarmInput
                leftIcon="search"
                value={pkgSearch}
                onChangeText={(val) => {
                  setPkgSearch(val);
                }}
                onSubmitEditing={() => void handleApplyPackageFilter(pkgSearch, pkgIncludeInactive)}
                placeholder="Buscar paquete o artículo incluido..."
                rightAdornment={
                  pkgSearch.length > 0 ? (
                    <Pressable
                      onPress={() => void handleApplyPackageFilter('', pkgIncludeInactive)}
                      hitSlop={8}
                    >
                      <Icon name="close" size={15} color={Colors.textSecondary} />
                    </Pressable>
                  ) : null
                }
              />

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Mostrar paquetes inactivos</Text>
                <WarmSwitch
                  value={pkgIncludeInactive}
                  accessibilityLabel="Mostrar paquetes inactivos"
                  onValueChange={(next) => void handleApplyPackageFilter(pkgSearch, next)}
                />
              </View>

              {filteredPackages.length === 0 ? (
                <View style={{ gap: Spacing.md }}>
                  <EmptyState
                    icon="inventory"
                    title="Sin paquetes registrados"
                    message="Agrupa artículos con precio preferente para cotizar eventos más rápido."
                  />
                  <Button
                    label="Crear paquete"
                    icon="plus"
                    variant="brand"
                    pill
                    size="lg"
                    fullWidth
                    onPress={openCreatePackageModal}
                  />
                </View>
              ) : (
                filteredPackages.map((pkg) => {
                  const retailSum = pkg.components.reduce(
                    (sum, c) => sum + (c.dailyPrice ?? 0) * c.qty,
                    0
                  );
                  const savings = retailSum > pkg.bundlePrice ? retailSum - pkg.bundlePrice : 0;
                  const isToggling = togglingPkgId === pkg.id;

                  return (
                    <Card
                      key={pkg.id}
                      elevated
                      style={!pkg.active ? { opacity: 0.72 } : undefined}
                    >
                      <View style={styles.cardTop}>
                        <View style={{ flex: 1 }}>
                          <View style={styles.pkgBadgeRow}>
                            <Badge
                              label="PAQUETE PROMOCIONAL"
                              bg={Colors.primarySoft}
                              text={Colors.lilac}
                              border={Colors.primaryBorder}
                            />
                            {!pkg.active ? (
                              <Badge
                                label="Inactivo"
                                bg={Colors.surfaceSecondary}
                                text={Colors.textSecondary}
                                border={Colors.border}
                              />
                            ) : null}
                            {savings > 0 ? (
                              <Badge
                                label={`Ahorro ${formatMXN(savings)}`}
                                bg={Colors.mintSoft}
                                text={Colors.mint}
                                border={Colors.mintBorder}
                              />
                            ) : null}
                          </View>
                          <Text style={styles.productName}>{pkg.name}</Text>
                          {pkg.description ? (
                            <Text style={styles.productMeta}>{pkg.description}</Text>
                          ) : null}
                        </View>
                        <View style={styles.priceBadge}>
                          <Text style={[styles.priceText, { color: Colors.mint }]}>
                            {formatMXN(pkg.bundlePrice)}
                          </Text>
                          <Text style={styles.priceSub}>por 24h</Text>
                        </View>
                      </View>

                      <View style={styles.pkgItems}>
                        {pkg.components.map((c) => (
                          <View key={c.productId} style={styles.pkgItemRow}>
                            <Icon name="checkCircle" size={15} color={Colors.mint} />
                            <Text style={styles.pkgItemText} numberOfLines={1}>
                              {c.qty}x {c.productName}
                            </Text>
                            {c.active === false ? (
                              <Badge
                                label="Inactivo"
                                bg={Colors.warningSoft}
                                text={Colors.warningDark}
                                border={Colors.warningBorder}
                              />
                            ) : null}
                          </View>
                        ))}
                      </View>

                      <View style={styles.cardActions}>
                        <View style={{ flex: 1 }}>
                          <Button
                            label="Editar"
                            icon="edit"
                            variant="secondary"
                            pill
                            size="sm"
                            fullWidth
                            onPress={() => openEditPackageModal(pkg)}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Button
                            label={
                              isToggling
                                ? 'Guardando...'
                                : pkg.active
                                  ? 'Desactivar'
                                  : 'Activar'
                            }
                            icon={pkg.active ? 'cancel' : 'checkCircle'}
                            variant={pkg.active ? 'ghost' : 'success'}
                            pill
                            size="sm"
                            fullWidth
                            loading={isToggling}
                            onPress={() => void handleTogglePackageActive(pkg)}
                          />
                        </View>
                      </View>
                    </Card>
                  );
                })
              )}
            </View>
          ) : null}

          {/* Tab 3: Damage & Inventory Logs */}
          {tab === 'logs' ? (
            <View style={styles.list}>
              {inventoryLogs.length === 0 ? (
                <EmptyState
                  icon="checklist"
                  title="Sin movimientos recientes"
                  message="Los ajustes de inventario y mermas en ruta aparecerán aquí."
                />
              ) : (
                inventoryLogs.map((log) => {
                  const badge =
                    log.type === 'damage'
                      ? {
                          label: 'Daño',
                          bg: Colors.coralSoft,
                          text: Colors.coralWarm,
                          border: Colors.coralBorder,
                        }
                      : log.type === 'missing'
                        ? {
                            label: 'Faltante',
                            bg: Colors.dangerSoft,
                            text: Colors.dangerDark,
                            border: Colors.dangerBorder,
                          }
                        : {
                            label: 'Ingreso / Reparación',
                            bg: Colors.mintSoft,
                            text: Colors.mint,
                            border: Colors.mintBorder,
                          };
                  return (
                    <Card key={log.id}>
                      <View style={styles.cardTop}>
                        <View style={{ flex: 1, gap: 4 }}>
                          <View style={styles.logTop}>
                            <Badge {...badge} />
                            {log.orderFolio ? (
                              <Text style={styles.logFolio}>{log.orderFolio}</Text>
                            ) : null}
                          </View>
                          <Text style={styles.productName}>{log.productName}</Text>
                          <Text style={styles.productMeta}>{log.reason}</Text>
                        </View>
                        <Text
                          style={[
                            styles.delta,
                            {
                              color:
                                log.quantityDelta >= 0 ? Colors.mint : Colors.coralStrong,
                            },
                          ]}
                        >
                          {log.quantityDelta >= 0 ? `+${log.quantityDelta}` : log.quantityDelta}
                        </Text>
                      </View>
                      <View style={styles.logFooter}>
                        <Text style={styles.logAuthor}>
                          {log.authorName} · {log.createdAt}
                        </Text>
                        {log.hasEvidence ? (
                          <View style={styles.evidenceTag}>
                            <Icon name="camera" size={14} color={Colors.sky} />
                            <Text style={styles.evidenceTagText}>Con evidencia</Text>
                          </View>
                        ) : null}
                      </View>
                    </Card>
                  );
                })
              )}
            </View>
          ) : null}
        </ScrollView>

        {/* Structured Inventory Adjust Modal */}
        <ModalSheet
          visible={Boolean(liveAdjustProduct)}
          title="Ajuste de inventario"
          subtitle={
            liveAdjustProduct
              ? `${liveAdjustProduct.name} · Físico ${liveAdjustProduct.totalQty} · Dañados ${liveAdjustProduct.damagedQty} · Faltantes ${liveAdjustProduct.missingQty}`
              : ''
          }
          onClose={() => setAdjustProduct(null)}
        >
          {liveAdjustProduct ? (
            <View style={{ gap: Spacing.md }}>
              <Text style={styles.formLabel}>Tipo de ajuste</Text>
              <View style={styles.adjustGrid}>
                {ADJUST_TYPES.map((opt) => {
                  const active = adjustType === opt.type;
                  return (
                    <Pressable
                      key={opt.type}
                      onPress={() => setAdjustType(opt.type)}
                      style={[
                        styles.adjustChoice,
                        active && { borderColor: opt.border, backgroundColor: opt.bg },
                      ]}
                    >
                      <Text style={[styles.adjustChoiceTitle, active && { color: opt.color }]}>
                        {opt.label}
                      </Text>
                      <Text style={styles.adjustChoiceDesc}>{opt.desc}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.adjustRow}>
                <Text style={styles.adjustLabel}>Cantidad ({'>'} 0)</Text>
                <View style={styles.stepper}>
                  <Pressable
                    onPress={() => setAdjustQty((q) => Math.max(1, q - 1))}
                    style={styles.stepBtn}
                  >
                    <Icon name="minus" size={16} color={Colors.text} />
                  </Pressable>
                  <Text style={styles.stepVal}>{adjustQty}</Text>
                  <Pressable onPress={() => setAdjustQty((q) => q + 1)} style={styles.stepBtn}>
                    <Icon name="plus" size={16} color={Colors.text} />
                  </Pressable>
                </View>
              </View>

              <WarmInput
                label="Notas / Motivo"
                placeholder="Ej. Reparación de soldadura en taller..."
                value={adjustNotes}
                onChangeText={setAdjustNotes}
              />

              <Button
                label={
                  uploadingPhoto
                    ? 'Subiendo foto...'
                    : adjustFileKey
                      ? 'Evidencia adjuntada (Cambiar)'
                      : 'Adjuntar foto de evidencia'
                }
                icon={adjustFileKey ? 'checkCircle' : 'camera'}
                variant="secondary"
                pill
                loading={uploadingPhoto}
                onPress={handleCaptureAdjustPhoto}
              />

              {adjustError ? <Text style={styles.errorText}>{adjustError}</Text> : null}

              <Button
                label={adjustSaving ? 'Aplicando ajuste...' : 'Guardar ajuste'}
                icon="check"
                variant="primary"
                pill
                loading={adjustSaving}
                onPress={handleSubmitAdjust}
                fullWidth
                size="lg"
              />
            </View>
          ) : null}
        </ModalSheet>

        {/* Create / Edit Product Modal */}
        <ModalSheet
          visible={productModalOpen}
          title={editingProduct ? 'Editar artículo' : 'Nuevo artículo'}
          subtitle={
            editingProduct
              ? `Actualizando ${editingProduct.name}`
              : 'Alta de artículo en catálogo'
          }
          onClose={() => setProductModalOpen(false)}
        >
          <WarmInput
            label="Nombre del artículo"
            placeholder="Ej. Silla Crossback Nogal"
            value={formName}
            onChangeText={setFormName}
          />

          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            <WarmInput
              containerStyle={{ flex: 1 }}
              label="SKU"
              placeholder="CB-NG01"
              value={formSku}
              onChangeText={setFormSku}
            />
            <WarmInput
              containerStyle={{ flex: 1 }}
              label="Categoría"
              placeholder="Sillas"
              value={formCategory}
              onChangeText={setFormCategory}
            />
          </View>

          <WarmInput
            label="Descripción"
            placeholder="Material, dimensiones o detalle..."
            value={formDesc}
            onChangeText={setFormDesc}
          />

          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            <WarmInput
              containerStyle={{ flex: 1 }}
              label="Stock total"
              keyboardType="number-pad"
              value={formQty}
              onChangeText={setFormQty}
            />
            <WarmInput
              containerStyle={{ flex: 1 }}
              label="Tarifa 24h (MXN)"
              keyboardType="decimal-pad"
              value={formPrice}
              onChangeText={setFormPrice}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-end' }}>
            <WarmInput
              containerStyle={{ flex: 1 }}
              label="Día extra (MXN)"
              keyboardType="decimal-pad"
              value={formExtraPrice}
              onChangeText={setFormExtraPrice}
              placeholder="Opcional"
            />
            <View style={{ flex: 1, gap: 6 }}>
              <View style={styles.fieldLabelRow}>
                <Text style={styles.fieldLabelInline} numberOfLines={1}>
                  Margen entre rentas (h)
                </Text>
                <Pressable
                  onPress={() => setShowBufferHelp((v) => !v)}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.infoBadgeBtn,
                    showBufferHelp && styles.infoBadgeBtnActive,
                    pressed && { opacity: 0.75 },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Explicación de margen entre rentas"
                >
                  <Text
                    style={[
                      styles.infoBadgeText,
                      showBufferHelp && styles.infoBadgeTextActive,
                    ]}
                  >
                    !
                  </Text>
                </Pressable>
              </View>
              <WarmInput
                keyboardType="number-pad"
                value={formBufferHours}
                onChangeText={setFormBufferHours}
                placeholder="4"
              />
            </View>
          </View>

          {showBufferHelp ? (
            <View style={styles.infoHelpBox}>
              <Icon name="info" size={16} color={Colors.sky} />
              <Text style={styles.infoHelpText}>
                Horas extra que se bloquean antes y después de cada evento para traslado,
                recolección o limpieza sin empalmar rentas (ej. 4 h para sillas/mesas, 12 h para
                mantelería o 0 si no necesitas margen).
              </Text>
            </View>
          ) : null}

          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Artículo activo para cotizaciones</Text>
            <WarmSwitch
              value={formActive}
              accessibilityLabel="Artículo activo para cotizaciones"
              onValueChange={setFormActive}
            />
          </View>

          {productError ? <Text style={styles.errorText}>{productError}</Text> : null}

          <Button
            label={
              savingProduct
                ? 'Guardando...'
                : editingProduct
                  ? 'Actualizar artículo'
                  : 'Crear artículo'
            }
            variant="brand"
            pill
            onPress={handleSaveProduct}
            loading={savingProduct}
            fullWidth
            size="lg"
            disabled={!formName.trim() || savingProduct}
          />
        </ModalSheet>

        {/* Create / Edit Package Modal */}
        <ModalSheet
          visible={pkgModalOpen}
          title={editingPackage ? 'Editar paquete' : 'Nuevo paquete'}
          subtitle={
            editingPackage
              ? 'Actualiza precio, estado o artículos incluidos'
              : 'Agrupa productos activos con un precio preferente por 24h'
          }
          onClose={() => setPkgModalOpen(false)}
        >
          <WarmInput
            label="Nombre del paquete"
            placeholder="Ej. Paquete Fiesta 50 Personas"
            value={pkgName}
            onChangeText={setPkgName}
          />
          <WarmInput
            label="Descripción (opcional)"
            placeholder="Ej. 5 mesas redondas con mantel + 50 sillas Tiffany"
            multiline
            value={pkgDesc}
            onChangeText={setPkgDesc}
          />
          <WarmInput
            label="Precio del paquete por 24h (MXN)"
            placeholder="Ej. 1850"
            keyboardType="decimal-pad"
            value={pkgPrice}
            onChangeText={setPkgPrice}
          />

          {editingPackage ? (
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Paquete activo para cotizaciones</Text>
              <WarmSwitch
                value={pkgActive}
                accessibilityLabel="Paquete activo para cotizaciones"
                onValueChange={setPkgActive}
              />
            </View>
          ) : null}

          <View style={styles.pkgPickerSection}>
            <View style={styles.fieldLabelRow}>
              <Text style={styles.formLabel}>Artículos incluidos ({pkgItems.length})</Text>
              {packageItemsRetailTotal > 0 ? (
                <Text style={styles.retailRefText}>
                  Valor individual: {formatMXN(packageItemsRetailTotal)}
                </Text>
              ) : null}
            </View>

            {pkgItems.length === 0 ? (
              <Text style={styles.pkgPickerHint}>
                Selecciona al menos un producto activo de la lista de abajo.
              </Text>
            ) : (
              <View style={{ gap: Spacing.sm }}>
                {pkgItems.map((it) => {
                  const prod = products.find((p) => p.id === it.productId);
                  return (
                    <View key={it.productId} style={styles.selectedPkgItemRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.selectedPkgItemName} numberOfLines={1}>
                          {prod?.name ?? 'Producto'}
                        </Text>
                        <Text style={styles.selectedPkgItemSub}>
                          {prod ? `${formatMXN(prod.dailyPrice)} c/u` : ''}
                        </Text>
                      </View>
                      <View style={styles.stepper}>
                        <Pressable
                          onPress={() => handleUpdatePackageItemQty(it.productId, it.quantity - 1)}
                          style={styles.stepBtn}
                          accessibilityRole="button"
                          accessibilityLabel="Disminuir cantidad"
                        >
                          <Icon name="minus" size={16} color={Colors.text} />
                        </Pressable>
                        <Text style={styles.stepVal}>{it.quantity}</Text>
                        <Pressable
                          onPress={() => handleUpdatePackageItemQty(it.productId, it.quantity + 1)}
                          style={styles.stepBtn}
                          accessibilityRole="button"
                          accessibilityLabel="Aumentar cantidad"
                        >
                          <Icon name="plus" size={16} color={Colors.text} />
                        </Pressable>
                      </View>
                      <Pressable
                        onPress={() => handleRemovePackageItem(it.productId)}
                        hitSlop={8}
                        style={styles.removeItemBtn}
                        accessibilityRole="button"
                        accessibilityLabel="Quitar artículo"
                      >
                        <Icon name="close" size={15} color={Colors.dangerDark} />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}

            <Text style={[styles.formLabel, { marginTop: Spacing.sm }]}>
              Agregar producto activo
            </Text>
            {activeProducts.length === 0 ? (
              <Text style={styles.pkgPickerHint}>
                Aún no tienes artículos activos en tu catálogo. Crea artículos primero en la pestaña
                Artículos.
              </Text>
            ) : availableProductsForPackage.length === 0 ? (
              <Text style={styles.pkgPickerHint}>
                Todos tus productos activos ya están incluidos en este paquete.
              </Text>
            ) : (
              <View style={styles.addProdChipWrap}>
                {availableProductsForPackage.map((prod) => (
                  <Pressable
                    key={prod.id}
                    onPress={() => handleAddProductToPackage(prod.id)}
                    style={({ pressed }) => [
                      styles.addProdChip,
                      pressed && { opacity: 0.78 },
                    ]}
                  >
                    <Icon name="plus" size={14} color={Colors.lilac} />
                    <Text style={styles.addProdChipText} numberOfLines={1}>
                      {prod.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {pkgError ? <Text style={styles.errorText}>{pkgError}</Text> : null}

          <Button
            label={
              savingPkg
                ? 'Guardando...'
                : editingPackage
                  ? 'Actualizar paquete'
                  : 'Crear paquete'
            }
            variant="brand"
            pill
            onPress={handleSavePackage}
            loading={savingPkg}
            fullWidth
            size="lg"
            disabled={!pkgName.trim() || pkgItems.length === 0 || savingPkg}
          />
        </ModalSheet>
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
    paddingBottom: 116,
    gap: Spacing.md + 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  title: {
    ...Typography.pageTitle,
  },
  subtitle: {
    ...Typography.caption,
  },
  segmentWrap: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#F7F7F8',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  segmentTextActive: {
    color: '#0A0A0A',
    fontWeight: '700',
  },
  chipRow: {
    gap: Spacing.xs + 2,
    paddingVertical: 2,
  },
  chip: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: 7,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: '#F7F7F8',
    borderColor: '#F7F7F8',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: '#0A0A0A',
    fontWeight: '700',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  list: {
    gap: Spacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  productName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  productMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  priceBadge: {
    alignItems: 'flex-end',
  },
  priceText: {
    ...Typography.numeric,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  priceSub: {
    ...Typography.numeric,
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  stockGrid: {
    flexDirection: 'row',
    gap: Spacing.xs + 2,
    marginTop: 4,
  },
  stockPill: {
    flex: 1,
    backgroundColor: Colors.surfaceSecondary,
    borderRadius: Radii.md,
    paddingVertical: Spacing.sm + 1,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stockVal: {
    ...Typography.numeric,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  stockLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 1,
  },
  cardActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 4,
  },
  pkgItems: {
    gap: 6,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  pkgItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  pkgItemText: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: '600',
  },
  logTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  logFolio: {
    ...Typography.numeric,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  delta: {
    ...Typography.numeric,
    fontSize: 18,
    fontWeight: '700',
  },
  logFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
    paddingTop: Spacing.sm,
  },
  logAuthor: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  evidenceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  evidenceTagText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.sky,
  },
  adjustGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  adjustChoice: {
    width: '48%',
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  adjustChoiceTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  adjustChoiceDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  adjustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  adjustLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    ...Typography.numeric,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    minWidth: 32,
    textAlign: 'center',
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.dangerDark,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  fieldLabelInline: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  infoBadgeBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.skySoft,
    borderWidth: 1,
    borderColor: Colors.skyBorder,
  },
  infoBadgeBtnActive: {
    backgroundColor: Colors.sky,
    borderColor: Colors.sky,
  },
  infoBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.sky,
  },
  infoBadgeTextActive: {
    color: '#0A0A0A',
  },
  infoHelpBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.skySoft,
    borderWidth: 1,
    borderColor: Colors.skyBorder,
  },
  infoHelpText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.text,
  },
  pkgBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  pkgPickerSection: {
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  retailRefText: {
    ...Typography.numeric,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.mint,
  },
  pkgPickerHint: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  selectedPkgItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm + 2,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selectedPkgItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  selectedPkgItemSub: {
    ...Typography.numeric,
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  removeItemBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addProdChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs + 2,
  },
  addProdChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    maxWidth: '100%',
  },
  addProdChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
});
