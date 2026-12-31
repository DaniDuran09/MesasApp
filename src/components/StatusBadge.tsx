import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Radii, Spacing } from '@/constants/theme';
import type { Fulfillment, OrderStatus } from '@/types';

export const BadgeTones = {
  ivory: {
    bg: '#F2F2F7',
    text: '#111113',
    border: 'transparent',
  },
  graphite: {
    bg: '#2F2F35',
    text: '#FFFFFF',
    border: 'rgba(255, 255, 255, 0.14)',
  },
  forest: {
    bg: '#1E5631',
    text: '#FFFFFF',
    border: 'transparent',
  },
  navy: {
    bg: '#234B7A',
    text: '#FFFFFF',
    border: 'transparent',
  },
  ochre: {
    bg: '#8A5316',
    text: '#FFFFFF',
    border: 'transparent',
  },
  crimson: {
    bg: '#8B2635',
    text: '#FFFFFF',
    border: 'transparent',
  },
} as const;

const SOLID_ORDER_STATUS: Record<
  OrderStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  draft: { label: 'Borrador', ...BadgeTones.graphite },
  pre_reserved: { label: 'PRE-RESERVADO', ...BadgeTones.ochre },
  confirmed: { label: 'Confirmado', ...BadgeTones.forest },
  assigned: { label: 'Asignado', ...BadgeTones.navy },
  loading: { label: 'En carga', ...BadgeTones.navy },
  in_route: { label: 'En ruta', ...BadgeTones.navy },
  delivered: { label: 'Entregado', ...BadgeTones.forest },
  in_pickup: { label: 'En recolección', ...BadgeTones.ochre },
  closed: { label: 'Cerrado', ...BadgeTones.graphite },
  expired: { label: 'Vencido', ...BadgeTones.crimson },
  cancelled: { label: 'Cancelado', ...BadgeTones.crimson },
};

const SOLID_FULFILLMENT_STATUS: Record<
  Fulfillment['status'],
  { label: string; bg: string; text: string; border: string }
> = {
  assigned: { label: 'POR CARGAR', ...BadgeTones.navy },
  loading: { label: 'EN CARGA', ...BadgeTones.navy },
  in_route: { label: 'EN RUTA', ...BadgeTones.navy },
  delivered: { label: 'ENTREGADO', ...BadgeTones.forest },
  in_pickup: { label: 'EN RECOLECCIÓN', ...BadgeTones.ochre },
  completed: { label: 'COMPLETADO', ...BadgeTones.forest },
};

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
  const meta = SOLID_ORDER_STATUS[status];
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
  const meta = SOLID_FULFILLMENT_STATUS[status];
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
