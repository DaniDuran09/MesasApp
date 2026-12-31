import type { OrderStatus } from '@/types';

export const Colors = {
  // Deep Dark Glassmorphism Canvas
  background: '#0A0A0A',
  backgroundSecondary: '#121212',
  surface: 'rgba(255, 255, 255, 0.08)',
  surfaceElevated: 'rgba(255, 255, 255, 0.12)',
  surfaceSecondary: 'rgba(255, 255, 255, 0.05)',
  surfaceSolid: '#151518',
  surfaceSubtle: 'rgba(255, 255, 255, 0.05)',
  secondary: 'rgba(255, 255, 255, 0.08)',

  // Crisp translucent hairlines
  border: 'rgba(255, 255, 255, 0.12)',
  borderSubtle: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.22)',

  // Contrasting light detail/profile header palette
  lightHeader: '#F2F2F2',
  lightHeaderBorder: '#E4E4E7',
  lightHeaderText: '#0E0E10',
  lightHeaderSub: '#636366',
  darkPill: '#0E0E10',
  darkPillBorder: 'rgba(255, 255, 255, 0.16)',

  // Typography
  text: '#F7F7F8',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  textInverse: '#0A0A0A',
  textOnColor: '#FFFFFF',

  // High-contrast Primary & Brand Lilac / Pink Pastel Gradient
  primary: '#F4F4F5',
  primaryDark: '#C4B5FD', // Soft pastel lilac link / highlight on dark
  primaryPressed: '#D4D4D8',
  primarySoft: 'rgba(196, 181, 253, 0.16)',
  primaryBorder: 'rgba(196, 181, 253, 0.36)',

  lilac: '#C4B5FD',
  pink: '#F472B6',
  brandGradient: ['#C4B5FD', '#F472B6'] as const,
  brandGradientSoft: ['rgba(196, 181, 253, 0.24)', 'rgba(244, 114, 182, 0.18)'] as const,

  // Sky Blue (Event dates, schedule windows, delivery info)
  sky: '#7DD3FC',
  skySoft: 'rgba(125, 211, 252, 0.16)',
  skyBorder: 'rgba(125, 211, 252, 0.36)',
  indigo: '#7DD3FC',
  indigoSoft: 'rgba(125, 211, 252, 0.16)',

  // Coral / Orange (Urgent alerts, pre_reserved expiring, escalations, in_route)
  coral: '#FF7E55',
  coralStrong: '#FF6B4A',
  coralWarm: '#FF9A62',
  coralSoft: 'rgba(255, 107, 74, 0.18)',
  coralBorder: 'rgba(255, 126, 85, 0.38)',

  // Mint / Pastel Green (Confirmed, available stock, active drivers)
  mint: '#6EE7B7',
  mintStrong: '#34D399',
  mintSoft: 'rgba(110, 231, 183, 0.16)',
  mintBorder: 'rgba(110, 231, 183, 0.36)',

  // Semantic state tokens
  success: '#34D399',
  successSoft: 'rgba(110, 231, 183, 0.16)',
  successBorder: 'rgba(110, 231, 183, 0.36)',
  successDark: '#6EE7B7',

  warning: '#FF8552',
  warningSoft: 'rgba(255, 133, 82, 0.18)',
  warningBorder: 'rgba(255, 154, 98, 0.38)',
  warningDark: '#FF9A62',

  danger: '#FF5A4E',
  dangerSoft: 'rgba(255, 90, 78, 0.18)',
  dangerBorder: 'rgba(255, 107, 94, 0.40)',
  dangerDark: '#FF7B72',

  info: '#7DD3FC',
  infoSoft: 'rgba(125, 211, 252, 0.16)',
  infoBorder: 'rgba(125, 211, 252, 0.36)',

  purple: '#C4B5FD',
  purpleSoft: 'rgba(196, 181, 253, 0.16)',
  purpleBorder: 'rgba(196, 181, 253, 0.36)',

  // Field / driver high-visibility tokens
  fieldBg: '#0A0A0A',
  fieldCard: 'rgba(255, 255, 255, 0.09)',
  fieldBorder: 'rgba(255, 255, 255, 0.20)',
  fieldActionPrimary: '#F7F7F8',
  fieldActionSuccess: '#34D399',
  fieldActionWarning: '#FF8552',
  fieldActionDanger: '#FF5A4E',

  // Glass surface compatibility aliases
  glassSurface: 'rgba(255, 255, 255, 0.08)',
  glassSurfaceStrong: 'rgba(255, 255, 255, 0.13)',
  glassSurfaceSubtle: 'rgba(255, 255, 255, 0.05)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',
  glassBorderSubtle: 'rgba(255, 255, 255, 0.08)',
  glassDarkSurface: 'rgba(16, 16, 20, 0.84)',
  glassDarkBorder: 'rgba(255, 255, 255, 0.14)',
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
  sm: 12,
  md: 18,
  lg: 24,
  xl: 28,
  xxl: 32,
  pill: 999,
} as const;

export const Typography = {
  pageTitle: {
    fontSize: 26,
    fontWeight: '700' as const,
    color: Colors.text,
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
    lineHeight: 21,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: Colors.text,
    lineHeight: 20,
  },
  caption: {
    fontSize: 13,
    fontWeight: '400' as const,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  overline: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.textSecondary,
    letterSpacing: 0.9,
  },
  numeric: {
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
} as const;

export const Shadow = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 3,
  },
  elevated: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.44,
    shadowRadius: 24,
    elevation: 6,
  },
  glassRim: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.36,
    shadowRadius: 18,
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
    bg: 'rgba(255, 255, 255, 0.08)',
    text: Colors.textSecondary,
    border: Colors.border,
  },
  pre_reserved: {
    label: 'PRE-RESERVADO',
    bg: Colors.coralSoft,
    text: Colors.coralWarm,
    border: Colors.coralBorder,
  },
  confirmed: {
    label: 'Confirmado',
    bg: Colors.mintSoft,
    text: Colors.mint,
    border: Colors.mintBorder,
  },
  assigned: {
    label: 'Asignado',
    bg: Colors.skySoft,
    text: Colors.sky,
    border: Colors.skyBorder,
  },
  loading: {
    label: 'En carga',
    bg: Colors.skySoft,
    text: Colors.sky,
    border: Colors.skyBorder,
  },
  in_route: {
    label: 'En ruta',
    bg: Colors.coralSoft,
    text: Colors.coralWarm,
    border: Colors.coralBorder,
  },
  delivered: {
    label: 'Entregado',
    bg: Colors.mintSoft,
    text: Colors.mint,
    border: Colors.mintBorder,
  },
  in_pickup: {
    label: 'En recolección',
    bg: Colors.warningSoft,
    text: Colors.warningDark,
    border: Colors.warningBorder,
  },
  closed: {
    label: 'Cerrado',
    bg: 'rgba(255, 255, 255, 0.07)',
    text: Colors.textSecondary,
    border: Colors.border,
  },
  expired: {
    label: 'Vencido',
    bg: Colors.dangerSoft,
    text: Colors.dangerDark,
    border: Colors.dangerBorder,
  },
  cancelled: {
    label: 'Cancelado',
    bg: 'rgba(255, 255, 255, 0.07)',
    text: Colors.textSecondary,
    border: Colors.border,
  },
};

export const FULFILLMENT_STATUS_META = {
  assigned: {
    label: 'POR CARGAR',
    bg: Colors.skySoft,
    text: Colors.sky,
    border: Colors.skyBorder,
  },
  loading: {
    label: 'EN CARGA',
    bg: Colors.coralSoft,
    text: Colors.coralWarm,
    border: Colors.coralBorder,
  },
  in_route: {
    label: 'EN RUTA',
    bg: Colors.coralSoft,
    text: Colors.coralWarm,
    border: Colors.coralBorder,
  },
  delivered: {
    label: 'ENTREGADO',
    bg: Colors.mintSoft,
    text: Colors.mint,
    border: Colors.mintBorder,
  },
  in_pickup: {
    label: 'EN RECOLECCIÓN',
    bg: Colors.warningSoft,
    text: Colors.warningDark,
    border: Colors.warningBorder,
  },
  completed: {
    label: 'COMPLETADO',
    bg: 'rgba(255, 255, 255, 0.08)',
    text: Colors.textSecondary,
    border: Colors.border,
  },
} as const;

export function formatMXN(value: number): string {
  const formatted = Math.abs(value)
    .toFixed(0)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return value < 0 ? `-$${formatted} MXN` : `$${formatted} MXN`;
}
