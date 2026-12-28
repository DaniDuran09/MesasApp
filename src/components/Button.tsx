import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/Icon';
import { Colors, Radii, Shadow, Spacing } from '@/constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'ghost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

const VARIANT_STYLES: Record<
  ButtonVariant,
  {
    gradient: readonly [string, string];
    text: string;
    border: string;
    isGlassClear?: boolean;
  }
> = {
  primary: {
    gradient: ['rgba(37, 99, 235, 0.92)', 'rgba(29, 78, 216, 0.96)'],
    text: Colors.textInverse,
    border: 'rgba(191, 219, 254, 0.65)',
  },
  secondary: {
    gradient: ['rgba(255, 255, 255, 0.80)', 'rgba(255, 255, 255, 0.56)'],
    text: Colors.text,
    border: 'rgba(255, 255, 255, 0.92)',
    isGlassClear: true,
  },
  success: {
    gradient: ['rgba(22, 163, 74, 0.92)', 'rgba(21, 128, 61, 0.96)'],
    text: Colors.textInverse,
    border: 'rgba(187, 247, 208, 0.65)',
  },
  danger: {
    gradient: ['rgba(220, 38, 38, 0.92)', 'rgba(185, 28, 28, 0.96)'],
    text: Colors.textInverse,
    border: 'rgba(254, 202, 202, 0.65)',
  },
  warning: {
    gradient: ['rgba(217, 119, 6, 0.92)', 'rgba(180, 83, 9, 0.96)'],
    text: Colors.textInverse,
    border: 'rgba(253, 230, 138, 0.65)',
  },
  ghost: {
    gradient: ['rgba(255, 255, 255, 0.34)', 'rgba(255, 255, 255, 0.14)'],
    text: Colors.primaryDark,
    border: 'rgba(191, 219, 254, 0.55)',
    isGlassClear: true,
  },
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  size = 'md',
  fullWidth = false,
  disabled = false,
  style,
}: ButtonProps) {
  const palette = VARIANT_STYLES[variant];
  const iconSize = size === 'lg' ? 21 : size === 'sm' ? 16 : 18;
  const radius = size === 'lg' ? Radii.lg : size === 'sm' ? Radii.sm + 2 : Radii.md + 2;

  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => {
        if (!disabled) scale.set(withSpring(0.97, { damping: 18, stiffness: 360 }));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, { damping: 18, stiffness: 360 }));
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.base,
        size === 'sm' && styles.sm,
        size === 'lg' && styles.lg,
        fullWidth && styles.fullWidth,
        variant !== 'ghost' && (Platform.OS !== 'android' || !palette.isGlassClear) && Shadow.card,
        {
          borderRadius: radius,
          borderColor: palette.border,
          opacity: disabled ? 0.45 : 1,
        },
        animatedStyle,
        style,
      ]}
    >
      {palette.isGlassClear && Platform.OS !== 'web' ? (
        <BlurView intensity={40} tint="light" style={[StyleSheet.absoluteFill, { borderRadius: radius }]} />
      ) : null}
      <LinearGradient
        colors={palette.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
      {/* Specular top edge */}
      <View
        pointerEvents="none"
        style={[
          styles.rim,
          {
            borderTopLeftRadius: radius,
            borderTopRightRadius: radius,
            backgroundColor: palette.isGlassClear
              ? 'rgba(255,255,255,0.95)'
              : 'rgba(255,255,255,0.38)',
          },
        ]}
      />
      <View style={styles.content}>
        {icon ? <Icon name={icon} size={iconSize} color={palette.text} /> : null}
        <Text
          style={[
            styles.label,
            size === 'sm' && styles.labelSm,
            size === 'lg' && styles.labelLg,
            { color: palette.text },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  sm: {
    minHeight: 38,
    paddingHorizontal: Spacing.md,
  },
  lg: {
    minHeight: 56,
    paddingHorizontal: Spacing.xl,
  },
  fullWidth: {
    width: '100%',
  },
  rim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1.2,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  labelSm: {
    fontSize: 13,
    fontWeight: '700',
  },
  labelLg: {
    fontSize: 17,
    fontWeight: '800',
  },
});
