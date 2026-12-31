import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmbientBackground } from '@/components/AmbientBackground';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/Icon';
import { EmptyState } from '@/components/ModalSheet';
import { Badge, BadgeTones } from '@/components/StatusBadge';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';
import type { AlertType } from '@/types';

const ALERT_META: Record<
  AlertType,
  { icon: IconName; color: string; bg: string; border: string; label: string }
> = {
  expiring_soon: {
    icon: 'timer',
    color: Colors.coralStrong,
    bg: Colors.coralSoft,
    border: Colors.coralBorder,
    label: 'Vencimiento',
  },
  pre_reservation: {
    icon: 'calendar',
    color: Colors.coralWarm,
    bg: Colors.coralSoft,
    border: Colors.coralBorder,
    label: 'Pre-reserva',
  },
  modification: {
    icon: 'swap',
    color: Colors.sky,
    bg: Colors.skySoft,
    border: Colors.skyBorder,
    label: 'Modificación',
  },
  damage_report: {
    icon: 'warning',
    color: Colors.coralWarm,
    bg: Colors.warningSoft,
    border: Colors.warningBorder,
    label: 'Daños / Mermas',
  },
  escalated: {
    icon: 'error',
    color: Colors.coralStrong,
    bg: Colors.dangerSoft,
    border: Colors.dangerBorder,
    label: 'Escalado',
  },
};

export default function AdminAlertsScreen() {
  const router = useRouter();
  const { alerts, markAlertRead } = useApp();
  const unread = alerts.filter((a) => !a.read).length;

  return (
    <AmbientBackground>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.title}>Alertas prioritarias</Text>
            <Text style={styles.subtitle}>
              {unread > 0
                ? `${unread} alerta${unread === 1 ? '' : 's'} pendiente${unread === 1 ? '' : 's'} de atención`
                : 'Todas las alertas han sido revisadas'}
            </Text>
          </View>

          {alerts.length === 0 ? (
            <EmptyState
              icon="alerts"
              title="Sin alertas activas"
              message="Las nuevas pre-reservas, vencimientos y reportes de daños aparecerán aquí."
            />
          ) : (
            <View style={styles.list}>
              {alerts.map((alert) => {
                const meta = ALERT_META[alert.type];
                return (
                  <Card
                    key={alert.id}
                    elevated={!alert.read}
                    onPress={() => {
                      markAlertRead(alert.id);
                      router.push(`/admin/orders/${alert.orderId}`);
                    }}
                    style={!alert.read ? styles.unreadCard : undefined}
                  >
                    <View style={styles.row}>
                      <View
                        style={[
                          styles.iconBox,
                          { backgroundColor: meta.bg, borderColor: meta.border },
                        ]}
                      >
                        <Icon name={meta.icon} size={20} color={meta.color} />
                      </View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={styles.topRow}>
                          <Badge
                            label={meta.label}
                            {...(alert.type === 'expiring_soon' || alert.type === 'escalated'
                              ? BadgeTones.crimson
                              : alert.type === 'damage_report' || alert.type === 'pre_reservation'
                                ? BadgeTones.ochre
                                : BadgeTones.navy)}
                          />
                          {!alert.read ? <View style={styles.dot} /> : null}
                        </View>
                        <Text style={styles.alertTitle}>{alert.title}</Text>
                        <Text style={styles.alertDesc}>{alert.description}</Text>

                        <View style={styles.footer}>
                          <Text style={styles.folio}>Pedido {alert.orderFolio}</Text>
                          <View style={styles.actionRow}>
                            <Text style={styles.actionText}>Abrir pedido</Text>
                            <Icon name="chevronRight" size={15} color={Colors.lilac} />
                          </View>
                        </View>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </ScrollView>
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
    gap: Spacing.lg,
  },
  header: {
    gap: 2,
  },
  title: {
    ...Typography.pageTitle,
  },
  subtitle: {
    ...Typography.caption,
  },
  list: {
    gap: Spacing.md,
  },
  unreadCard: {
    borderColor: Colors.coralBorder,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.coralStrong,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  alertDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  folio: {
    ...Typography.numeric,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.lilac,
  },
});
