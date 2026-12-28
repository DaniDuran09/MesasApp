import type { OrderStatus } from '@/types';

export const Colors = {
  // Brand / Indigo-Blue accent
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primarySoft: '#EFF6FF',
  primaryBorder: '#BFDBFE',
  indigo: '#4F46E5',
  indigoSoft: '#EEF2FF',

  // Light modern neutrals
  background: '#F4F6FA',
  surface: '#FFFFFF',
  surfaceSubtle: '#F8FAFC',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  // Text
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textInverse: '#FFFFFF',

  // Semantic
  success: '#16A34A',
  successSoft: '#F0FDF4',
  successBorder: '#BBF7D0',
  successDark: '#15803D',

  warning: '#D97706',
  warningSoft: '#FFFBEB',
  warningBorder: '#FDE68A',
  warningDark: '#B45309',

  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',
  dangerDark: '#B91C1C',

  info: '#0284C7',
  infoSoft: '#F0F9FF',
  infoBorder: '#BAE6FD',

  purple: '#7C3AED',
  purpleSoft: '#F5F3FF',
  purpleBorder: '#DDD6FE',

  // High contrast tokens for Employee / field mode
  fieldBg: '#EAF0F8',
  fieldCard: 'rgba(255, 255, 255, 0.82)',
  fieldBorder: 'rgba(15, 23, 42, 0.22)',
  fieldActionPrimary: '#1D4ED8',
  fieldActionSuccess: '#15803D',
  fieldActionWarning: '#B45309',
  fieldActionDanger: '#B91C1C',

  // Apple Liquid Glass tokens
  glassSurface: 'rgba(255, 255, 255, 0.64)',
  glassSurfaceStrong: 'rgba(255, 255, 255, 0.82)',
  glassSurfaceSubtle: 'rgba(255, 255, 255, 0.44)',
  glassBorder: 'rgba(255, 255, 255, 0.85)',
  glassBorderSubtle: 'rgba(148, 163, 184, 0.24)',
  glassDarkSurface: 'rgba(15, 23, 42, 0.78)',
  glassDarkBorder: 'rgba(255, 255, 255, 0.22)',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

export const Shadow = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 3,
  },
  elevated: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 7,
  },
  glassRim: {
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
} as const;

export interface StatusMeta {
  label: string;
  bg: string;
  text: string;
  border: string;
}

export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  draft: {
    label: 'Borrador',
    bg: 'rgba(241, 245, 249, 0.85)',
    text: '#475569',
    border: 'rgba(148, 163, 184, 0.4)',
  },
  pre_reserved: {
    label: 'Pre-reservado',
    bg: Colors.warningSoft,
    text: Colors.warningDark,
    border: Colors.warningBorder,
  },
  confirmed: {
    label: 'Confirmado',
    bg: Colors.primarySoft,
    text: Colors.primaryDark,
    border: Colors.primaryBorder,
  },
  assigned: {
    label: 'Asignado',
    bg: Colors.indigoSoft,
    text: Colors.indigo,
    border: '#C7D2FE',
  },
  loading: {
    label: 'En carga',
    bg: Colors.infoSoft,
    text: Colors.info,
    border: Colors.infoBorder,
  },
  in_route: {
    label: 'En ruta',
    bg: Colors.purpleSoft,
    text: Colors.purple,
    border: Colors.purpleBorder,
  },
  delivered: {
    label: 'Entregado',
    bg: Colors.successSoft,
    text: Colors.successDark,
    border: Colors.successBorder,
  },
  in_pickup: {
    label: 'En recolección',
    bg: Colors.warningSoft,
    text: Colors.warningDark,
    border: Colors.warningBorder,
  },
  closed: {
    label: 'Cerrado',
    bg: '#F1F5F9',
    text: '#334155',
    border: Colors.borderStrong,
  },
  expired: {
    label: 'Vencido',
    bg: Colors.dangerSoft,
    text: Colors.dangerDark,
    border: Colors.dangerBorder,
  },
  cancelled: {
    label: 'Cancelado',
    bg: '#F1F5F9',
    text: '#64748B',
    border: Colors.border,
  },
};

export const FULFILLMENT_STATUS_META = {
  assigned: {
    label: 'Por cargar',
    bg: Colors.indigoSoft,
    text: Colors.indigo,
    border: '#C7D2FE',
  },
  loading: {
    label: 'En carga',
    bg: Colors.infoSoft,
    text: Colors.info,
    border: Colors.infoBorder,
  },
  in_route: {
    label: 'En ruta',
    bg: Colors.purpleSoft,
    text: Colors.purple,
    border: Colors.purpleBorder,
  },
  delivered: {
    label: 'Entregado',
    bg: Colors.successSoft,
    text: Colors.successDark,
    border: Colors.successBorder,
  },
  in_pickup: {
    label: 'En recolección',
    bg: Colors.warningSoft,
    text: Colors.warningDark,
    border: Colors.warningBorder,
  },
  completed: {
    label: 'Completado',
    bg: '#F1F5F9',
    text: '#334155',
    border: Colors.borderStrong,
  },
} as const;

export function formatMXN(value: number): string {
  const formatted = Math.abs(value)
    .toFixed(0)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return value < 0 ? `-$${formatted} MXN` : `$${formatted} MXN`;
}
