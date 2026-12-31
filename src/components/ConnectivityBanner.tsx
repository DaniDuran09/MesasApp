import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Colors, Radii, Spacing } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';

interface ConnectivityBannerProps {
  onOpenOutbox?: () => void;
}

export function ConnectivityBanner({ onOpenOutbox }: ConnectivityBannerProps) {
  const { isOnline, outbox, isSyncing } = useApp();
  const pendingCount = outbox.filter(
    (m) => m.status === 'pending' || m.status === 'failed' || m.status === 'syncing'
  ).length;

  const bgColor = isSyncing
    ? Colors.coralSoft
    : isOnline
      ? Colors.surface
      : Colors.dangerSoft;

  const borderColor = isSyncing
    ? Colors.coralBorder
    : isOnline
      ? Colors.border
      : Colors.dangerBorder;

  const fgColor = Colors.text;
  const iconColor = isSyncing
    ? Colors.coralWarm
    : isOnline
      ? Colors.mint
      : Colors.dangerDark;

  const statusText = isSyncing
    ? 'Sincronizando cola local...'
    : isOnline
      ? pendingCount > 0
        ? `En línea · ${pendingCount} en cola`
        : 'En línea · Sincronizado'
      : `Sin señal · ${pendingCount} pendiente${pendingCount === 1 ? '' : 's'}`;

  return (
    <View style={styles.outerWrap}>
      <View style={[styles.container, { backgroundColor: bgColor, borderColor }]}>
        <Pressable
          onPress={onOpenOutbox}
          style={styles.left}
          accessibilityRole="button"
          accessibilityLabel="Ver cola offline"
        >
          <View style={[styles.dot, { backgroundColor: iconColor }]} />
          <Icon
            name={isSyncing ? 'sync' : isOnline ? 'wifi' : 'wifiOff'}
            size={16}
            color={iconColor}
          />
          <Text style={[styles.text, { color: fgColor }]} numberOfLines={1}>
            {statusText}
          </Text>
        </Pressable>

        {onOpenOutbox && pendingCount > 0 ? (
          <Pressable
            onPress={onOpenOutbox}
            style={({ pressed }) => [
              styles.togglePill,
              {
                backgroundColor: 'rgba(255, 255, 255, 0.10)',
                borderColor: Colors.border,
              },
              pressed && { opacity: 0.78 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Ver cola de sincronización"
          >
            <Text style={[styles.toggleText, { color: fgColor }]}>Ver cola</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    paddingBottom: Spacing.xs,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: Spacing.sm + 3,
    borderRadius: Radii.pill,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  text: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  togglePill: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 5,
    borderWidth: 1,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
