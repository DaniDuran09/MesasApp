import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { GlassSurface } from '@/components/GlassSurface';
import { Colors, Radii, Spacing } from '@/constants/theme';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  highContrast?: boolean;
  elevated?: boolean;
  borderRadius?: number;
  onPress?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Card({
  children,
  style,
  highContrast = false,
  elevated = false,
  borderRadius = Radii.lg,
  onPress,
}: CardProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const flatStyle = StyleSheet.flatten(style) ?? {};
  const customBorderColor = flatStyle.borderColor;
  const customBg = typeof flatStyle.backgroundColor === 'string' ? flatStyle.backgroundColor : undefined;

  const surface = (
    <GlassSurface
      variant={elevated ? 'elevated' : 'regular'}
      tintColor={customBg ?? (highContrast ? Colors.fieldCard : undefined)}
      interactive={Boolean(onPress)}
      borderRadius={borderRadius}
      style={[
        highContrast && styles.highContrastBorder,
        customBorderColor ? { borderColor: customBorderColor } : null,
        style,
      ]}
      contentStyle={styles.content}
    >
      {children}
    </GlassSurface>
  );

  if (onPress) {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={() => {
          scale.set(withTiming(0.988, { duration: 100 }));
          opacity.set(withTiming(0.9, { duration: 100 }));
        }}
        onPressOut={() => {
          scale.set(withTiming(1, { duration: 150 }));
          opacity.set(withTiming(1, { duration: 150 }));
        }}
        style={animatedStyle}
      >
        {surface}
      </AnimatedPressable>
    );
  }

  return surface;
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.lg + 2,
    gap: Spacing.sm + 2,
  },
  highContrastBorder: {
    borderWidth: 1,
    borderColor: Colors.fieldBorder,
  },
});
