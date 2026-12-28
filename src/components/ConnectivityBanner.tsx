import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';

import { Icon } from '@/components/Icon';
import { Colors, Radii, Shadow, Spacing } from '@/constants/theme';
import { useApp } from '@/features/auth/AppContext';

interface ConnectivityBannerProps {
  onOpenOutbox?: () => void;
}

export function ConnectivityBanner({ onOpenOutbox }: ConnectivityBannerProps) {
  const { isOnline, toggleOnline, outbox, isSyncing } = useApp();
  const pendingCount = outbox.filter((m) => m.status === 'pending' || m.status === 'failed').length;

  const tintOverlay = isSyncing
    ? 'rgba(37, 99, 235, 0.84)'
    : isOnline
      ? 'rgba(21, 128, 61, 0.86)'
      : 'rgba(15, 23, 42, 0.86)';

  const statusText = isSyncing
    ? 'Sincronizando Outbox...'
    : isOnline
      ? pendingCount > 0
        ? `En línea · ${pendingCount} pendiente${pendingCount === 1 ? '' : 's'}`
        : 'En línea · Al día'
      : `Sin señal · ${pendingCount} pendiente${pendingCount === 1 ? '' : 's'}`;

  return (
    <View style={styles.outerWrap}>
      <View style={[styles.container, { backgroundColor: tintOverlay }]}>
        <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
        <Pressable
          onPress={onOpenOutbox}
          style={styles.left}
          accessibilityRole="button"
          accessibilityLabel="Ver cola offline"
        >
          <Icon
            name={isSyncing ? 'sync' : isOnline ? 'wifi' : 'wifiOff'}
            size={18}
            color={Colors.textInverse}
          />
          <Text style={styles.text} numberOfLines={1}>
            {statusText}
          </Text>
        </Pressable>

        <Pressable
          onPress={toggleOnline}
          style={({ pressed }) => [styles.togglePill, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
          accessibilityLabel="Simular cambio de señal"
        >
          <Text style={styles.toggleText}>{isOnline ? 'Simular offline' : 'Reconectar'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xs,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    overflow: 'hidden',
    gap: Spacing.sm,
    ...Shadow.card,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  text: {
    flex: 1,
    color: Colors.textInverse,
    fontSize: 13,
    fontWeight: '800',
  },
  togglePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.42)',
  },
  toggleText: {
    color: Colors.textInverse,
    fontSize: 11,
    fontWeight: '800',
  },
});
