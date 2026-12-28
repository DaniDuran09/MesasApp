import { SymbolView } from 'expo-symbols';
import type { SFSymbol } from 'sf-symbols-typescript';
import type { AndroidSymbol } from 'expo-symbols';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

export type IconName =
  | 'orders'
  | 'alerts'
  | 'inventory'
  | 'logistics'
  | 'route'
  | 'check'
  | 'checkCircle'
  | 'close'
  | 'cancel'
  | 'plus'
  | 'minus'
  | 'search'
  | 'pin'
  | 'map'
  | 'directions'
  | 'phone'
  | 'camera'
  | 'signature'
  | 'edit'
  | 'logout'
  | 'user'
  | 'users'
  | 'wifi'
  | 'wifiOff'
  | 'sync'
  | 'cloudDone'
  | 'cloudOff'
  | 'clock'
  | 'timer'
  | 'back'
  | 'chevronRight'
  | 'shield'
  | 'calendar'
  | 'warning'
  | 'error'
  | 'wrench'
  | 'checklist'
  | 'lock'
  | 'mail'
  | 'eye'
  | 'eyeOff'
  | 'info'
  | 'swap'
  | 'chair'
  | 'truck'
  | 'warehouse'
  | 'refresh'
  | 'upload'
  | 'taskAlt'
  | 'pending'
  | 'filter';

const ICON_MAP: Record<IconName, { ios: SFSymbol; android: AndroidSymbol; web: AndroidSymbol }> = {
  orders: { ios: 'doc.text.fill', android: 'receipt_long', web: 'receipt_long' },
  alerts: { ios: 'bell.fill', android: 'notifications', web: 'notifications' },
  inventory: { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' },
  logistics: { ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' },
  route: { ios: 'location.fill', android: 'route', web: 'route' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  checkCircle: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  cancel: { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' },
  plus: { ios: 'plus', android: 'add', web: 'add' },
  minus: { ios: 'minus', android: 'remove', web: 'remove' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  pin: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  map: { ios: 'map', android: 'map', web: 'map' },
  directions: { ios: 'location.fill', android: 'directions', web: 'directions' },
  phone: { ios: 'phone.fill', android: 'call', web: 'call' },
  camera: { ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' },
  signature: { ios: 'signature', android: 'draw', web: 'draw' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  user: { ios: 'person.fill', android: 'person', web: 'person' },
  users: { ios: 'person.2.fill', android: 'group', web: 'group' },
  wifi: { ios: 'wifi', android: 'wifi', web: 'wifi' },
  wifiOff: { ios: 'wifi.slash', android: 'wifi_off', web: 'wifi_off' },
  sync: { ios: 'arrow.triangle.2.circlepath', android: 'sync', web: 'sync' },
  cloudDone: { ios: 'cloud.fill', android: 'cloud_done', web: 'cloud_done' },
  cloudOff: { ios: 'icloud.slash', android: 'cloud_off', web: 'cloud_off' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  timer: { ios: 'timer', android: 'timer', web: 'timer' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  shield: { ios: 'shield.checkered', android: 'verified_user', web: 'verified_user' },
  calendar: { ios: 'calendar', android: 'event', web: 'event' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning', web: 'warning' },
  error: { ios: 'exclamationmark.triangle', android: 'error', web: 'error' },
  wrench: { ios: 'wrench.and.screwdriver.fill', android: 'build', web: 'build' },
  checklist: { ios: 'checklist', android: 'checklist', web: 'checklist' },
  lock: { ios: 'lock.fill', android: 'lock', web: 'lock' },
  mail: { ios: 'envelope.fill', android: 'mail', web: 'mail' },
  eye: { ios: 'eye', android: 'visibility', web: 'visibility' },
  eyeOff: { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  swap: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
  chair: { ios: 'chair.fill', android: 'chair', web: 'chair' },
  truck: { ios: 'truck.box', android: 'local_shipping', web: 'local_shipping' },
  warehouse: { ios: 'shippingbox', android: 'warehouse', web: 'warehouse' },
  refresh: { ios: 'arrow.triangle.2.circlepath', android: 'refresh', web: 'refresh' },
  upload: { ios: 'doc.text', android: 'upload', web: 'upload' },
  taskAlt: { ios: 'checkmark.circle', android: 'task_alt', web: 'task_alt' },
  pending: { ios: 'clock', android: 'pending_actions', web: 'pending_actions' },
  filter: { ios: 'magnifyingglass', android: 'filter_list', web: 'filter_list' },
};

interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
}

export function Icon({ name, size = 20, color = '#0F172A', style }: IconProps) {
  return <SymbolView name={ICON_MAP[name]} size={size} tintColor={color} style={style} />;
}
