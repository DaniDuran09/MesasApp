import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/Icon';
import { Colors, Radii, Shadow, Spacing } from '@/constants/theme';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'ghost'
  | 'brand'
  | 'glass';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  size?: 'sm' | 'md' | 'lg';
  pill?: boolean;
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}

const VARIANT_STYLES: Record<
  ButtonVariant,
  {
    bg: string;
    pressedBg: string;
    text: string;
    border: string;
  }
> = {
  primary: {
    bg: '#F7F7F8',
    pressedBg: '#DFDFE4',
    text: '#0A0A0A',
    border: 'rgba(255, 255, 255, 0.9)',
  },
  brand: {
    bg: Colors.lilac,
    pressedBg: '#B49FFA',
    text: '#0A0A0A',
    border: 'rgba(255, 255, 255, 0.28)',
  },
  glass: {
    bg: 'rgba(255, 255, 255, 0.14)',
    pressedBg: 'rgba(255, 255, 255, 0.22)',
    text: '#FFFFFF',
    border: 'rgba(255, 255, 255, 0.24)',
  },
  secondary: {
    bg: 'rgba(255, 255, 255, 0.08)',
    pressedBg: 'rgba(255, 255, 255, 0.14)',
    text: Colors.text,
    border: Colors.border,
  },
  success: {
    bg: Colors.mintStrong,
    pressedBg: '#27B882',
    text: '#061A11',
    border: 'rgba(110, 231, 183, 0.55)',
  },
  danger: {
    bg: Colors.danger,
    pressedBg: '#DF4439',
    text: '#FFFFFF',
    border: 'rgba(255, 123, 114, 0.55)',
  },
  warning: {
    bg: Colors.coral,
    pressedBg: '#E8683E',
    text: '#140804',
    border: 'rgba(255, 154, 98, 0.60)',
  },
  ghost: {
    bg: 'transparent',
    pressedBg: 'rgba(255, 255, 255, 0.08)',
    text: Colors.lilac,
    border: Colors.border,
  },
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  size = 'md',
  pill = false,
  fullWidth = false,
  disabled = false,
  loading = false,
  style,
}: ButtonProps) {
  const palette = VARIANT_STYLES[variant];
  const iconSize = size === 'lg' ? 19 : size === 'sm' ? 15 : 17;
  const radius = pill
    ? Radii.pill
    : size === 'lg'
      ? Radii.md + 2
      : size === 'sm'
        ? Radii.sm
        : Radii.md;
  const isDisabled = disabled || loading;

  const [pressed, setPressed] = React.useState(false);
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const innerContent = (
    <View style={styles.content}>
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : icon ? (
        <Icon name={icon} size={iconSize} color={palette.text} />
      ) : null}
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
  );

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={isDisabled}
      onPressIn={() => {
        if (!isDisabled) {
          setPressed(true);
          scale.set(withTiming(0.984, { duration: 100 }));
        }
      }}
      onPressOut={() => {
        setPressed(false);
        scale.set(withTiming(1, { duration: 140 }));
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.base,
        size === 'sm' && styles.sm,
        size === 'lg' && styles.lg,
        fullWidth && styles.fullWidth,
        variant !== 'ghost' && Platform.OS !== 'android' && Shadow.card,
        {
          borderRadius: radius,
          borderColor: palette.border,
          backgroundColor:
            variant === 'brand'
              ? 'transparent'
              : pressed && !isDisabled
                ? palette.pressedBg
                : palette.bg,
          opacity: isDisabled ? 0.45 : 1,
        },
        animatedStyle,
        style,
      ]}
    >
      {variant === 'brand' ? (
        <LinearGradient
          colors={Colors.brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
      ) : null}
      {innerContent}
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
    minHeight: 54,
    paddingHorizontal: Spacing.xl,
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  labelSm: {
    fontSize: 13,
  },
  labelLg: {
    fontSize: 15,
  },
});
