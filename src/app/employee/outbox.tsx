import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ConnectivityBanner } from '@/components/ConnectivityBanner';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/StatusBadge';
import { Colors, Radii, Spacing } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';

export default function EmployeeOutboxScreen() {
  const insets = useSafeAreaInsets();
  const { outbox, isOnline, isSyncing, syncOutboxNow, toggleOnline } = useApp();
  const pendingCount = outbox.filter((m) => m.status === 'pending' || m.status === 'failed').length;
  const topOffset = Platform.OS === 'ios' ? Spacing.md : insets.top + 56 + Spacing.md;

  return (
    <AmbientBackground variant="field">
      <View style={styles.screen}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[styles.content, { paddingTop: topOffset }]}
          showsVerticalScrollIndicator={false}
        >
          <ConnectivityBanner />

          <Card highContrast elevated>
            <View style={styles.rowLeft}>
              <View
                style={[
                  styles.bigIcon,
                  {
                    backgroundColor: isOnline
                      ? 'rgba(240, 253, 244, 0.9)'
                      : 'rgba(255, 251, 235, 0.9)',
                  },
                ]}
              >
                <Icon
                  name={isOnline ? 'cloudDone' : 'cloudOff'}
                  size={26}
                  color={isOnline ? Colors.successDark : Colors.warningDark}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.summaryTitle}>
                  {pendingCount > 0
                    ? `${pendingCount} operación${pendingCount === 1 ? '' : 'es'} en cola local`
                    : 'Cola sincronizada al 100%'}
                </Text>
                <Text style={styles.summarySub}>
                  Patrón Outbox FIFO con clave idempotente `client_mutation_id` (simulado).
                </Text>
              </View>
            </View>

            <View style={styles.btnStack}>
              <Button
                label={isSyncing ? 'Sincronizando...' : 'Sincronizar ahora'}
                icon="sync"
                variant="primary"
                size="lg"
                fullWidth
                disabled={!isOnline || pendingCount === 0 || isSyncing}
                onPress={syncOutboxNow}
              />
              <Button
                label={isOnline ? 'Simular pérdida de señal (Offline)' : 'Restaurar señal (Online)'}
                icon={isOnline ? 'wifiOff' : 'wifi'}
                variant="secondary"
                fullWidth
                onPress={toggleOnline}
              />
            </View>
          </Card>

          <Text style={styles.sectionTitle}>Historial de mutaciones ({outbox.length})</Text>

          <View style={styles.list}>
            {outbox.map((mut) => {
              const statusMeta =
                mut.status === 'synced'
                  ? {
                      label: 'Sincronizado',
                      bg: Colors.successSoft,
                      text: Colors.successDark,
                      border: Colors.successBorder,
                    }
                  : mut.status === 'syncing'
                    ? {
                        label: 'Sincronizando',
                        bg: Colors.primarySoft,
                        text: Colors.primaryDark,
                        border: Colors.primaryBorder,
                      }
                    : {
                        label: 'Pendiente',
                        bg: Colors.warningSoft,
                        text: Colors.warningDark,
                        border: Colors.warningDark,
                      };

              return (
                <Card key={mut.clientMutationId}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.mutId}>{mut.clientMutationId}</Text>
                    <Badge {...statusMeta} />
                  </View>
                  <Text style={styles.mutSummary}>{mut.summary}</Text>
                  <Text style={styles.mutMeta}>
                    Pedido {mut.orderFolio} · Tipo: {mut.type}
                  </Text>
                  {mut.localFileLabel ? (
                    <View style={styles.fileBox}>
                      <Icon name="camera" size={16} color={Colors.primaryDark} />
                      <Text style={styles.fileText}>{mut.localFileLabel}</Text>
                    </View>
                  ) : null}
                </Card>
              );
            })}
          </View>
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
    paddingTop: 72,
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
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
  },
  summarySub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  btnStack: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: Colors.text,
  },
  list: {
    gap: Spacing.md,
  },
  mutId: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textMuted,
    fontFamily: 'monospace',
  },
  mutSummary: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  mutMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  fileBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(239, 246, 255, 0.85)',
    borderRadius: Radii.sm + 2,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs + 2,
    marginTop: 4,
  },
  fileText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
    flex: 1,
  },
});
