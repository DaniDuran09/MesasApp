import { BlurView } from 'expo-blur';
import React from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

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

const WEB_GLASS_FILTER = (
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
      } as unknown as ViewStyle)
    : undefined
);

export function GlassSurface({
  children,
  style,
  contentStyle,
  intensity,
  variant = 'regular',
  borderRadius = Radii.lg,
  tintColor,
  fill = false,
}: GlassSurfaceProps) {
  const shadowStyle =
    Platform.OS === 'android'
      ? undefined
      : variant === 'elevated'
        ? Shadow.elevated
        : variant === 'subtle'
          ? undefined
          : Shadow.card;

  const surfaceBg =
    tintColor ??
    (variant === 'elevated'
      ? Platform.OS === 'android'
        ? 'rgba(30, 31, 37, 0.90)'
        : 'rgba(255, 255, 255, 0.11)'
      : variant === 'subtle'
        ? Platform.OS === 'android'
          ? 'rgba(22, 23, 27, 0.84)'
          : 'rgba(255, 255, 255, 0.05)'
        : variant === 'dark'
          ? 'rgba(16, 16, 20, 0.86)'
          : Platform.OS === 'android'
            ? 'rgba(26, 27, 32, 0.88)'
            : Colors.surface);

  const borderColor =
    variant === 'elevated' || variant === 'dark'
      ? 'rgba(255, 255, 255, 0.18)'
      : Colors.border;

  const blurAmount =
    intensity ?? (variant === 'elevated' ? 34 : variant === 'dark' ? 40 : 24);

  return (
    <View
      style={[
        styles.base,
        shadowStyle,
        WEB_GLASS_FILTER,
        {
          borderRadius,
          backgroundColor: surfaceBg,
          borderColor,
          borderWidth: 1,
        },
        fill && StyleSheet.absoluteFill,
        style,
      ]}
    >
      {Platform.OS === 'ios' ? (
        <BlurView
          intensity={blurAmount}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View style={contentStyle}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
});
