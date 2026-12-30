import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';

interface AmbientBackgroundProps {
  children: React.ReactNode;
  variant?: 'default' | 'field';
}

export function AmbientBackground({ children, variant = 'default' }: AmbientBackgroundProps) {
  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#0A0A0A', '#0E0E11', '#121212']}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Subtle ambient light halos so glassmorphic layers refract subtle depth */}
      <View
        pointerEvents="none"
        style={[
          styles.orbTopLeft,
          {
            backgroundColor:
              variant === 'field' ? 'rgba(125, 211, 252, 0.09)' : 'rgba(196, 181, 253, 0.09)',
          },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.orbMidRight,
          {
            backgroundColor:
              variant === 'field' ? 'rgba(110, 231, 183, 0.07)' : 'rgba(255, 107, 74, 0.07)',
          },
        ]}
      />
      <View pointerEvents="none" style={styles.orbBottom} />

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    overflow: 'hidden',
  },
  orbTopLeft: {
    position: 'absolute',
    top: -120,
    left: -90,
    width: 320,
    height: 320,
    borderRadius: 160,
  },
  orbMidRight: {
    position: 'absolute',
    top: 240,
    right: -130,
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  orbBottom: {
    position: 'absolute',
    bottom: -140,
    left: 40,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(244, 114, 182, 0.05)',
  },
});
