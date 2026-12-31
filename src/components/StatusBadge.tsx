import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import {
  FULFILLMENT_STATUS_META,
  ORDER_STATUS_META,
  Radii,
  Spacing,
} from '@/constants/theme';
import type { Fulfillment, OrderStatus } from '@/types';

interface StatusBadgeProps {
  label: string;
  bg: string;
  text: string;
  border: string;
  large?: boolean;
  style?: ViewStyle;
}

export function Badge({ label, bg, text, border, large = false, style }: StatusBadgeProps) {
  return (
    <View
      style={[
        styles.badge,
        large && styles.badgeLarge,
        { backgroundColor: bg, borderColor: border },
        style,
      ]}
    >
      <Text style={[styles.text, large && styles.textLarge, { color: text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function OrderStatusBadge({
  status,
  large = false,
  style,
}: {
  status: OrderStatus;
  large?: boolean;
  style?: ViewStyle;
}) {
  const meta = ORDER_STATUS_META[status];
  return <Badge {...meta} large={large} style={style} />;
}

export function FulfillmentStatusBadge({
  status,
  large = false,
  style,
}: {
  status: Fulfillment['status'];
  large?: boolean;
  style?: ViewStyle;
}) {
  const meta = FULFILLMENT_STATUS_META[status];
  return <Badge {...meta} large={large} style={style} />;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm + 3,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  badgeLarge: {
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: 5,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.25,
  },
  textLarge: {
    fontSize: 12,
    fontWeight: '700',
  },
});
