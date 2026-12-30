import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Colors, Radii, Spacing, Typography } from '@/constants/theme';

export function CountdownPill({ expiresAt }: { expiresAt: string }) {
  const [remainingMin, setRemainingMin] = useState(() =>
    Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 60_000))
  );

  useEffect(() => {
    const id = setInterval(() => {
      setRemainingMin(
        Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 60_000))
      );
    }, 30_000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const urgent = remainingMin <= 45;
  const hrs = Math.floor(remainingMin / 60);
  const mins = remainingMin % 60;
  const label = hrs > 0 ? `Vence en ${hrs}h ${mins}m` : `Vence en ${mins}m`;

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: Colors.coralSoft,
          borderColor: urgent ? Colors.coralStrong : Colors.coralBorder,
        },
      ]}
    >
      <Icon
        name="timer"
        size={13}
        color={urgent ? Colors.coralStrong : Colors.coralWarm}
      />
      <Text
        style={[
          styles.label,
          { color: urgent ? Colors.coralWarm : Colors.coralWarm },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.sm + 3,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  label: {
    ...Typography.numeric,
    fontSize: 11,
    fontWeight: '700',
  },
});
