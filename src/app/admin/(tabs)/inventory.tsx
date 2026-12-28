import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { GlassSurface } from '@/components/GlassSurface';
import { Icon } from '@/components/Icon';
import { ModalSheet } from '@/components/ModalSheet';
import { Badge } from '@/components/StatusBadge';
import { Colors, formatMXN, Radii, Shadow, Spacing } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';
import type { Product } from '@/types';

type SectionTab = 'products' | 'packages' | 'logs';

export default function AdminInventoryScreen() {
  const { products, packages, inventoryLogs, addProduct, adjustProductStock } = useApp();
  const [tab, setTab] = useState<SectionTab>('products');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newModel, setNewModel] = useState('');
  const [newQty, setNewQty] = useState('50');
  const [newPrice, setNewPrice] = useState('35');

  const handleCreateProduct = () => {
    if (!newName.trim()) return;
    addProduct({
      name: newName.trim(),
      model: newModel.trim() || 'MOD-01',
      category: 'Sillas',
      totalQty: Math.max(1, Number(newQty) || 10),
      damagedQty: 0,
      missingQty: 0,
      dailyPrice: Math.max(1, Number(newPrice) || 20),
      bufferHours: 4,
    });
    setNewName('');
    setNewModel('');
    setShowAddModal(false);
  };

  const liveSelected = selectedProduct
    ? products.find((p) => p.id === selectedProduct.id) ?? null
    : null;

  return (
    <AmbientBackground>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Inventario y tarifas</Text>
              <Text style={styles.subtitle}>Stock físico, mermas, paquetes y auditoría</Text>
            </View>
            {tab === 'products' ? (
              <Button
                label="Nuevo"
                icon="plus"
                size="sm"
                onPress={() => setShowAddModal(true)}
              />
            ) : null}
          </View>

          {/* Glass Segmented Control */}
          <GlassSurface variant="subtle" borderRadius={Radii.lg} contentStyle={styles.segmentWrap}>
            {(
              [
                { key: 'products', label: 'Artículos' },
                { key: 'packages', label: 'Paquetes' },
                { key: 'logs', label: 'Mermas' },
              ] as const
            ).map((item) => {
              const active = tab === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setTab(item.key)}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </GlassSurface>

          {tab === 'products' ? (
            <View style={styles.list}>
              {products.map((product) => {
                const available = Math.max(
                  0,
                  product.totalQty - product.damagedQty - product.missingQty
                );
                return (
                  <Card
                    key={product.id}
                    onPress={() => setSelectedProduct(product)}
                  >
                    <View style={styles.cardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.productName}>{product.name}</Text>
                        <Text style={styles.productMeta}>
                          {product.model} · {product.category} · Buffer {product.bufferHours}h
                        </Text>
                      </View>
                      <View style={styles.priceBadge}>
                        <Text style={styles.priceText}>{formatMXN(product.dailyPrice)}</Text>
                        <Text style={styles.priceSub}>/ 24h</Text>
                      </View>
                    </View>

                    <View style={styles.stockGrid}>
                      <View style={[styles.stockBox, { backgroundColor: 'rgba(240, 253, 244, 0.8)' }]}>
                        <Text style={[styles.stockVal, { color: Colors.successDark }]}>
                          {available}
                        </Text>
                        <Text style={styles.stockLabel}>Disponible</Text>
                      </View>
                      <View style={styles.stockBox}>
                        <Text style={styles.stockVal}>{product.totalQty}</Text>
                        <Text style={styles.stockLabel}>Total</Text>
                      </View>
                      <View style={[styles.stockBox, { backgroundColor: 'rgba(255, 251, 235, 0.8)' }]}>
                        <Text style={[styles.stockVal, { color: Colors.warningDark }]}>
                          {product.damagedQty}
                        </Text>
                        <Text style={styles.stockLabel}>Dañado</Text>
                      </View>
                      <View style={[styles.stockBox, { backgroundColor: 'rgba(254, 242, 242, 0.8)' }]}>
                        <Text style={[styles.stockVal, { color: Colors.dangerDark }]}>
                          {product.missingQty}
                        </Text>
                        <Text style={styles.stockLabel}>Faltante</Text>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          ) : null}

          {tab === 'packages' ? (
            <View style={styles.list}>
              {packages.map((pkg) => (
                <Card key={pkg.id}>
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.productName}>{pkg.name}</Text>
                      <Text style={styles.productMeta}>{pkg.description}</Text>
                    </View>
                    <Badge
                      label={formatMXN(pkg.price)}
                      bg={Colors.primarySoft}
                      text={Colors.primaryDark}
                      border={Colors.primaryBorder}
                      large
                    />
                  </View>
                  <View style={styles.pkgItems}>
                    {pkg.items.map((item) => (
                      <View key={item.productId} style={styles.pkgItemRow}>
                        <Icon name="checkCircle" size={16} color={Colors.successDark} />
                        <Text style={styles.pkgItemText}>
                          {item.quantity} × {item.productName}
                        </Text>
                      </View>
                    ))}
                  </View>
                </Card>
              ))}
            </View>
          ) : null}

          {tab === 'logs' ? (
            <View style={styles.list}>
              {inventoryLogs.map((log) => {
                const isPositive = log.quantityDelta > 0;
                const badgeColor =
                  log.type === 'damage'
                    ? { bg: Colors.warningSoft, text: Colors.warningDark, border: Colors.warningBorder, label: 'Daño' }
                    : log.type === 'missing'
                      ? { bg: Colors.dangerSoft, text: Colors.dangerDark, border: Colors.dangerBorder, label: 'Faltante' }
                      : { bg: Colors.successSoft, text: Colors.successDark, border: Colors.successBorder, label: 'Reparación' };
                return (
                  <Card key={log.id}>
                    <View style={styles.cardTop}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.logTop}>
                          <Badge {...badgeColor} />
                          {log.orderFolio ? (
                            <Text style={styles.logFolio}>{log.orderFolio}</Text>
                          ) : null}
                        </View>
                        <Text style={[styles.productName, { marginTop: 6 }]}>
                          {log.productName}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.delta,
                          { color: isPositive ? Colors.successDark : Colors.dangerDark },
                        ]}
                      >
                        {isPositive ? `+${log.quantityDelta}` : log.quantityDelta}
                      </Text>
                    </View>
                    <Text style={styles.productMeta}>{log.reason}</Text>
                    <View style={styles.logFooter}>
                      <Text style={styles.logAuthor}>
                        {log.authorName} · {log.createdAt}
                      </Text>
                      {log.hasEvidence ? (
                        <View style={styles.evidenceTag}>
                          <Icon name="camera" size={13} color={Colors.primary} />
                          <Text style={styles.evidenceTagText}>Con evidencia</Text>
                        </View>
                      ) : null}
                    </View>
                  </Card>
                );
              })}
            </View>
          ) : null}
        </ScrollView>

        {/* Adjust Stock Modal */}
        <ModalSheet
          visible={Boolean(liveSelected)}
          title={liveSelected?.name ?? ''}
          subtitle={
            liveSelected ? `Modelo ${liveSelected.model} · Ajuste rápido de inventario` : ''
          }
          onClose={() => setSelectedProduct(null)}
        >
          {liveSelected ? (
            <View style={{ gap: Spacing.md }}>
              {(
                [
                  { field: 'totalQty', label: 'Total físico en bodega', value: liveSelected.totalQty },
                  { field: 'damagedQty', label: 'Unidades dañadas', value: liveSelected.damagedQty },
                  { field: 'missingQty', label: 'Unidades faltantes', value: liveSelected.missingQty },
                ] as const
              ).map((row) => (
                <View key={row.field} style={styles.adjustRow}>
                  <Text style={styles.adjustLabel}>{row.label}</Text>
                  <View style={styles.stepper}>
                    <Pressable
                      onPress={() => adjustProductStock(liveSelected.id, row.field, -1)}
                      style={styles.stepBtn}
                    >
                      <Icon name="minus" size={18} color={Colors.text} />
                    </Pressable>
                    <Text style={styles.stepVal}>{row.value}</Text>
                    <Pressable
                      onPress={() => adjustProductStock(liveSelected.id, row.field, 1)}
                      style={styles.stepBtn}
                    >
                      <Icon name="plus" size={18} color={Colors.text} />
                    </Pressable>
                  </View>
                </View>
              ))}
              <Button
                label="Listo"
                onPress={() => setSelectedProduct(null)}
                fullWidth
                size="lg"
              />
            </View>
          ) : null}
        </ModalSheet>

        {/* Add Product Modal */}
        <ModalSheet
          visible={showAddModal}
          title="Nuevo artículo"
          subtitle="Alta simulada en el catálogo local"
          onClose={() => setShowAddModal(false)}
        >
          <View style={styles.formField}>
            <Text style={styles.formLabel}>Nombre del artículo</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Ej. Silla Crossback Nogal"
              value={newName}
              onChangeText={setNewName}
              placeholderTextColor={Colors.textMuted}
            />
          </View>
          <View style={styles.formField}>
            <Text style={styles.formLabel}>Modelo / SKU</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Ej. CB-NG01"
              value={newModel}
              onChangeText={setNewModel}
              placeholderTextColor={Colors.textMuted}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            <View style={[styles.formField, { flex: 1 }]}>
              <Text style={styles.formLabel}>Cantidad total</Text>
              <TextInput
                style={styles.formInput}
                keyboardType="number-pad"
                value={newQty}
                onChangeText={setNewQty}
              />
            </View>
            <View style={[styles.formField, { flex: 1 }]}>
              <Text style={styles.formLabel}>Tarifa / 24h (MXN)</Text>
              <TextInput
                style={styles.formInput}
                keyboardType="number-pad"
                value={newPrice}
                onChangeText={setNewPrice}
              />
            </View>
          </View>
          <Button
            label="Guardar artículo"
            onPress={handleCreateProduct}
            fullWidth
            size="lg"
            disabled={!newName.trim()}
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
    paddingBottom: 112,
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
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
  segmentWrap: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: Colors.glassSurfaceStrong,
    ...Shadow.card,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  segmentTextActive: {
    color: Colors.text,
    fontWeight: '800',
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
  productName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  productMeta: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  priceBadge: {
    alignItems: 'flex-end',
  },
  priceText: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  priceSub: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  stockGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 4,
  },
  stockBox: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.58)',
    borderRadius: Radii.md,
    paddingVertical: Spacing.sm + 2,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  stockVal: {
    fontSize: 17,
    fontWeight: '900',
    color: Colors.text,
  },
  stockLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 1,
  },
  pkgItems: {
    gap: 6,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.22)',
  },
  pkgItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  pkgItemText: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '600',
  },
  logTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  logFolio: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  delta: {
    fontSize: 20,
    fontWeight: '900',
  },
  logFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.22)',
    paddingTop: Spacing.sm,
  },
  logAuthor: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  evidenceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  evidenceTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  adjustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.22)',
  },
  adjustLabel: {
    fontSize: 14,
    fontWeight: '700',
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
    borderRadius: Radii.sm + 2,
    backgroundColor: Colors.glassSurfaceStrong,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
    minWidth: 36,
    textAlign: 'center',
  },
  formField: {
    gap: 6,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  formInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    fontSize: 15,
    color: Colors.text,
  },
});
