import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ConnectivityBanner } from '@/components/ConnectivityBanner';
import { Icon } from '@/components/Icon';
import { EmptyState } from '@/components/ModalSheet';
import { Badge } from '@/components/StatusBadge';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';

export default function EmployeeOutboxScreen() {
  const {
    outbox,
    isOnline,
    networkConnected,
    simulatedOffline,
    isSyncing,
    syncOutboxNow,
    toggleOnline,
    retryOutboxItem,
    clearSyncedOutbox,
  } = useApp();

  const pendingCount = outbox.filter(
    (m) => m.status === 'pending' || m.status === 'failed' || m.status === 'syncing'
  ).length;
  const syncedCount = outbox.filter((m) => m.status === 'synced').length;

  return (
    <AmbientBackground variant="field">
      <View style={styles.screen}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <ConnectivityBanner />

          <Card highContrast borderRadius={Radii.xl}>
            <View style={styles.rowLeft}>
              <View
                style={[
                  styles.bigIcon,
                  {
                    backgroundColor: isOnline ? Colors.mintSoft : Colors.coralSoft,
                    borderColor: isOnline ? Colors.mintBorder : Colors.coralBorder,
                  },
                ]}
              >
                <Icon
                  name={isOnline ? 'cloudDone' : 'cloudOff'}
                  size={24}
                  color={isOnline ? Colors.mint : Colors.coralWarm}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.summaryTitle}>
                  {pendingCount > 0
                    ? `${pendingCount} operación${pendingCount === 1 ? '' : 'es'} en cola local`
                    : 'Cola sincronizada al 100%'}
                </Text>
                <Text style={styles.summarySub}>
                  Cola persistente FIFO en SQLite con clave de idempotencia única y subida segura de
                  fotografías en 3 pasos.
                </Text>
                <Text style={styles.netMeta}>
                  Red dispositivo (NetInfo): {networkConnected ? 'Conectado' : 'Sin señal'} ·{' '}
                  {simulatedOffline ? 'Simulación offline activa' : 'Modo normal'}
                </Text>
              </View>
            </View>

            <View style={styles.btnStack}>
              <Button
                label={isSyncing ? 'Sincronizando...' : 'Sincronizar ahora'}
                icon="sync"
                variant="brand"
                pill
                size="lg"
                fullWidth
                disabled={!isOnline || pendingCount === 0 || isSyncing}
                onPress={() => void syncOutboxNow()}
              />
              <Button
                label={
                  simulatedOffline
                    ? 'Desactivar simulación offline'
                    : 'Simular pérdida de señal (Offline)'
                }
                icon={isOnline ? 'wifiOff' : 'wifi'}
                variant="secondary"
                pill
                fullWidth
                onPress={toggleOnline}
              />
              {syncedCount > 0 ? (
                <Button
                  label={`Limpiar historial sincronizado (${syncedCount})`}
                  icon="checkCircle"
                  variant="ghost"
                  pill
                  fullWidth
                  onPress={() => void clearSyncedOutbox()}
                />
              ) : null}
            </View>
          </Card>

          <Text style={styles.sectionTitle}>Cola persistente ({outbox.length})</Text>

          {outbox.length === 0 ? (
            <EmptyState
              icon="cloudDone"
              title="Sin mutaciones pendientes"
              message="Los cambios de estado y fotos capturadas en ruta aparecerán aquí en orden FIFO."
            />
          ) : (
            <View style={styles.list}>
              {outbox.map((mut) => {
                const statusMeta =
                  mut.status === 'synced'
                    ? {
                        label: 'Sincronizado',
                        bg: Colors.mintSoft,
                        text: Colors.mint,
                        border: Colors.mintBorder,
                      }
                    : mut.status === 'syncing'
                      ? {
                          label: 'Sincronizando',
                          bg: Colors.skySoft,
                          text: Colors.sky,
                          border: Colors.skyBorder,
                        }
                      : mut.status === 'failed'
                        ? {
                            label: `Error (${mut.retryCount})`,
                            bg: Colors.dangerSoft,
                            text: Colors.dangerDark,
                            border: Colors.dangerBorder,
                          }
                        : {
                            label: 'Pendiente',
                            bg: Colors.coralSoft,
                            text: Colors.coralWarm,
                            border: Colors.coralBorder,
                          };

                return (
                  <Card key={mut.clientMutationId}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.mutId} numberOfLines={1}>
                        {mut.clientMutationId}
                      </Text>
                      <Badge {...statusMeta} />
                    </View>
                    <Text style={styles.mutSummary}>{mut.summary}</Text>
                    <Text style={styles.mutMeta}>
                      Pedido {mut.orderFolio} · Tipo: {mut.type}
                    </Text>

                    {mut.errorMessage ? (
                      <Text style={styles.errorText}>{mut.errorMessage}</Text>
                    ) : null}

                    {mut.localPhotoUri ? (
                      <Image source={{ uri: mut.localPhotoUri }} style={styles.thumb} />
                    ) : mut.localFileLabel ? (
                      <View style={styles.fileBox}>
                        <Icon name="camera" size={16} color={Colors.sky} />
                        <Text style={styles.fileText}>{mut.localFileLabel}</Text>
                      </View>
                    ) : null}

                    {mut.status === 'failed' ? (
                      <Button
                        label="Reintentar envío"
                        icon="refresh"
                        variant="warning"
                        pill
                        size="sm"
                        onPress={() => void retryOutboxItem(mut.clientMutationId)}
                      />
                    ) : null}
                  </Card>
                );
              })}
            </View>
          )}
        </ScrollView>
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
    paddingBottom: Spacing.xxxl,
    gap: Spacing.lg,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  bigIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  summarySub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  netMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 4,
  },
  btnStack: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.sectionTitle,
  },
  list: {
    gap: Spacing.md,
  },
  mutId: {
    ...Typography.numeric,
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    fontFamily: 'monospace',
  },
  mutSummary: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  mutMeta: {
    ...Typography.numeric,
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.dangerDark,
  },
  thumb: {
    width: '100%',
    height: 140,
    borderRadius: Radii.md,
  },
  fileBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: Spacing.xs + 4,
    marginTop: 4,
  },
  fileText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
});
