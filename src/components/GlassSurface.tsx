import React from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';

import { Colors, Radii, Shadow } from '@/constants/theme';

interface GlassSurfaceProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  intensity?: number;
  tint?: 'light' | 'dark' | 'extraLight';
  variant?: 'regular' | 'elevated' | 'subtle' | 'dark';
  borderRadius?: number;
  interactive?: boolean;
  tintColor?: string;
  fill?: boolean;
}

const HAS_NATIVE_LIQUID_GLASS =
  Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

export function GlassSurface({
  children,
  style,
  contentStyle,
  intensity = 52,
  tint = 'light',
  variant = 'regular',
  borderRadius = Radii.lg,
  interactive = false,
  tintColor,
  fill = false,
}: GlassSurfaceProps) {
  const isDark = variant === 'dark';

  const outerShadow =
    Platform.OS === 'android'
      ? undefined
      : variant === 'elevated'
        ? Shadow.elevated
        : variant === 'subtle'
          ? undefined
          : Shadow.glassRim;

  const borderColor = isDark
    ? Colors.glassDarkBorder
    : Platform.OS === 'android'
      ? 'rgba(203, 213, 225, 0.72)'
      : Colors.glassBorder;

  const fallbackFill = isDark
    ? Colors.glassDarkSurface
    : variant === 'elevated'
      ? Platform.OS === 'android'
        ? 'rgba(255, 255, 255, 0.90)'
        : Colors.glassSurfaceStrong
      : variant === 'subtle'
        ? Colors.glassSurfaceSubtle
        : Platform.OS === 'android'
          ? 'rgba(255, 255, 255, 0.84)'
          : Colors.glassSurface;

  const resolvedNativeTint =
    tintColor ??
    (isDark
      ? 'rgba(15, 23, 42, 0.52)'
      : variant === 'elevated'
        ? 'rgba(255, 255, 255, 0.54)'
        : variant === 'subtle'
          ? undefined
          : 'rgba(255, 255, 255, 0.34)');

  if (HAS_NATIVE_LIQUID_GLASS) {
    return (
      <View style={[outerShadow, { borderRadius }, fill && StyleSheet.absoluteFill, style]}>
        <GlassView
          glassEffectStyle={variant === 'subtle' ? 'clear' : 'regular'}
          isInteractive={interactive}
          colorScheme={isDark ? 'dark' : 'light'}
          tintColor={resolvedNativeTint}
          style={[
            styles.base,
            fill && StyleSheet.absoluteFill,
            { borderRadius, borderColor, borderWidth: 1 },
          ]}
        >
          <View style={contentStyle}>{children}</View>
        </GlassView>
      </View>
    );
  }

  return (
    <View style={[outerShadow, { borderRadius }, fill && StyleSheet.absoluteFill, style]}>
      <View
        style={[
          styles.base,
          fill && StyleSheet.absoluteFill,
          { borderRadius, borderColor, borderWidth: 1, backgroundColor: fallbackFill },
        ]}
      >
        <BlurView
          intensity={intensity}
          tint={isDark ? 'dark' : tint}
          style={[StyleSheet.absoluteFill, { borderRadius, overflow: 'hidden' }]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={
            isDark
              ? ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.02)']
              : ['rgba(255,255,255,0.74)', 'rgba(255,255,255,0.28)']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius }]}
        />
        {/* Top specular highlight edge */}
        <View
          pointerEvents="none"
          style={[
            styles.topSpecular,
            {
              borderTopLeftRadius: borderRadius,
              borderTopRightRadius: borderRadius,
              backgroundColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.92)',
            },
          ]}
        />
        <View style={contentStyle}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
  topSpecular: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1.2,
    opacity: 0.85,
  },
});
