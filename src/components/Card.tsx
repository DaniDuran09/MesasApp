import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { GlassSurface } from '@/components/GlassSurface';
import { Colors, Radii, Spacing } from '@/constants/theme';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  highContrast?: boolean;
  elevated?: boolean;
  onPress?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Card({
  children,
  style,
  highContrast = false,
  elevated = false,
  onPress,
}: CardProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const flatStyle = StyleSheet.flatten(style) ?? {};
  const customBorderColor = flatStyle.borderColor;

  const surface = (
    <GlassSurface
      variant={elevated ? 'elevated' : 'regular'}
      interactive={Boolean(onPress)}
      borderRadius={Radii.lg}
      intensity={highContrast ? 64 : 52}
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
          scale.set(withSpring(0.985, { damping: 18, stiffness: 320 }));
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { damping: 18, stiffness: 320 }));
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
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  highContrastBorder: {
    borderWidth: 1.5,
    borderColor: Colors.fieldBorder,
  },
});
