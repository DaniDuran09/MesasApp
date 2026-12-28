import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface AmbientBackgroundProps {
  children: React.ReactNode;
  variant?: 'default' | 'field';
}

export function AmbientBackground({ children, variant = 'default' }: AmbientBackgroundProps) {
  const isField = variant === 'field';

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={
          isField
            ? ['#E9F0FA', '#F2F6FC', '#E6EEF9']
            : ['#EEF4FF', '#F6F8FC', '#F2EEFF']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Subtle atmospheric light orbs for glass refraction */}
      <View
        pointerEvents="none"
        style={[
          styles.orbTopRight,
          { backgroundColor: isField ? 'rgba(59, 130, 246, 0.14)' : 'rgba(99, 102, 241, 0.14)' },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.orbMidLeft,
          { backgroundColor: isField ? 'rgba(14, 165, 233, 0.10)' : 'rgba(56, 189, 248, 0.12)' },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.orbBottomRight,
          { backgroundColor: isField ? 'rgba(16, 185, 129, 0.08)' : 'rgba(168, 85, 247, 0.09)' },
        ]}
      />

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F3F6FB',
  },
  orbTopRight: {
    position: 'absolute',
    top: -90,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  orbMidLeft: {
    position: 'absolute',
    top: '34%',
    left: -110,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  orbBottomRight: {
    position: 'absolute',
    bottom: -80,
    right: -60,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
});
