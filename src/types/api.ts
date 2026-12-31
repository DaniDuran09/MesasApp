export type UserRole = 'superadmin' | 'admin' | 'employee';

export type OrderStatus =
  | 'draft'
  | 'pre_reserved'
  | 'confirmed'
  | 'assigned'
  | 'loading'
  | 'in_route'
  | 'delivered'
  | 'in_pickup'
  | 'closed'
  | 'expired'
  | 'cancelled';

export type FulfillmentType = 'delivery' | 'pickup';
export type ChecklistStatus = 'pending' | 'in_progress' | 'completed';
export type EvidenceType = 'delivery' | 'pickup' | 'damage';
export type InventoryLogType = 'broken' | 'lost' | 'restocked' | 'repaired';
export type LocationSource = 'text_only' | 'pin_manual' | 'maps_link' | 'whatsapp_location';

export interface OrderPackageItemSnapshot {
  productId: string;
  productName: string;
  quantityPerPackage: number;
  totalQuantity: number;
  availableQty: number;
  isAvailable: boolean;
}

export interface OrderPackageSnapshot {
  packageId: string;
  packageName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  isAvailable: boolean;
  items: OrderPackageItemSnapshot[];
}

export type DecimalString = string;

export function toMoneyNumber(value: DecimalString | number | null | undefined): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function toDecimalString(value: DecimalString | number | null | undefined): DecimalString {
  return toMoneyNumber(value).toFixed(2);
}

export interface ApiTenant {
  id: string;
  name: string;
  slug: string;
  officialPhone?: string | null;
  subscriptionStatus?: string | null;
  defaultShippingFee?: DecimalString;
  defaultManeuverFee?: DecimalString;
  defaultNightDeliveryFee?: DecimalString;
}

export interface TenantSettings {
  defaultShippingFee: DecimalString;
  defaultManeuverFee: DecimalString;
  defaultNightDeliveryFee: DecimalString;
  preReserveHours: number;
  currency: string;
  originAddress: string | null;
}

export interface UpdateTenantSettingsRequest {
  defaultShippingFee?: number;
  defaultManeuverFee?: number;
  defaultNightDeliveryFee?: number;
  preReserveHours?: number;
  originAddress?: string | null;
}

export interface ApiUser {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  isActive?: boolean;
  fcmToken?: string | null;
  tenant?: ApiTenant | null;
}

export interface LoginRequest {
  phone: string;
  password: string;
}

export interface RegisterBusinessRequest {
  businessName: string;
  officialPhone: string;
  ownerName: string;
  ownerPhone?: string;
  password: string;
  email?: string;
}

export interface CreateUserRequest {
  name: string;
  phone: string;
  password: string;
  role?: 'employee' | 'admin';
  email?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: ApiUser;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken?: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  env?: string;
  modes?: Record<string, unknown>;
  timestamp?: string;
}

export interface ApiProduct {
  id: string;
  tenantId: string;
  name: string;
  sku?: string | null;
  category: string;
  description?: string | null;
  totalStock: number;
  damagedQty: number;
  missingQty: number;
  dailyPrice: DecimalString;
  extraDayRate?: DecimalString | null;
  bufferHours: number;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProductRequest {
  name: string;
  sku?: string;
  category: string;
  description?: string;
  totalStock: number;
  dailyPrice: number;
  extraDayRate?: number;
  bufferHours?: number;
  active?: boolean;
}

export interface UpdateProductRequest {
  name?: string;
  sku?: string | null;
  category?: string;
  description?: string | null;
  totalStock?: number;
  dailyPrice?: number;
  extraDayRate?: number | null;
  bufferHours?: number;
  active?: boolean;
}

export interface ApiPackageProductSummary {
  id: string;
  sku: string | null;
  name: string;
  category: string;
  dailyPrice: DecimalString;
  totalQty: number;
  active: boolean;
}

export interface ApiPackageItem {
  id: string;
  tenantId: string;
  packageId: string;
  productId: string;
  quantity: number;
  product?: ApiPackageProductSummary;
}

export interface ApiPackage {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  dailyPrice: DecimalString;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  items: ApiPackageItem[];
}

export interface PackageItemInput {
  productId: string;
  quantity: number;
}

export interface CreatePackageRequest {
  name: string;
  description?: string;
  dailyPrice: number;
  items: PackageItemInput[];
}

export interface UpdatePackageRequest {
  name?: string;
  description?: string | null;
  dailyPrice?: number;
  active?: boolean;
  items?: PackageItemInput[];
}

export interface ApiShippingZone {
  id: string;
  tenantId: string;
  name: string;
  postalCodes: string[];
  neighborhoods: string[];
  flatFee: DecimalString;
  extraKmFee: DecimalString;
  maneuverFee: DecimalString;
  createdAt?: string;
}

export interface CreateShippingZoneRequest {
  name: string;
  postalCodes: string[];
  neighborhoods: string[];
  flatFee: number;
  extraKmFee?: number;
  maneuverFee?: number;
}

export interface ApiVehicle {
  id: string;
  tenantId: string;
  plates: string;
  model: string;
  capacityNotes?: string | null;
  defaultDriverId?: string | null;
  defaultDriver?: Pick<ApiUser, 'id' | 'name' | 'email' | 'phone'> | null;
  active?: boolean;
  createdAt?: string;
}

export interface CreateVehicleRequest {
  plates: string;
  model: string;
  capacityNotes?: string;
  defaultDriverId?: string;
}

export interface InventoryAdjustRequest {
  productId: string;
  type: InventoryLogType;
  quantity: number;
  notes?: string;
  evidenceFileKey?: string;
}

export interface ApiInventoryLog {
  id: string;
  tenantId: string;
  productId: string;
  type: InventoryLogType;
  quantity: number;
  notes?: string | null;
  evidenceFileKey?: string | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface InventoryAdjustResponse {
  product: ApiProduct;
  log: ApiInventoryLog;
}

export interface ApiCustomer {
  id: string;
  tenantId: string;
  waId?: string | null;
  name: string;
  phone?: string | null;
  email?: string | null;
  isAnonymized: boolean;
  createdAt?: string;
}

export interface ApiOrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: DecimalString;
  product?: ApiProduct | null;
}

export interface ApiFulfillment {
  id: string;
  orderId: string;
  employeeId?: string | null;
  vehicleId?: string | null;
  type: FulfillmentType;
  scheduledAt: string;
  startedAt?: string | null;
  completedAt?: string | null;
  checklistStatus: ChecklistStatus;
  checklistData?: Record<string, unknown> | null;
  employee?: Pick<ApiUser, 'id' | 'name' | 'email' | 'phone'> | null;
  vehicle?: Pick<ApiVehicle, 'id' | 'plates' | 'model'> | null;
}

export interface ApiOrderEvidence {
  id: string;
  orderId: string;
  fulfillmentId?: string | null;
  fileKey: string;
  evidenceType: EvidenceType;
  uploadedBy?: string | null;
  metadata?: Record<string, unknown> | null;
  capturedAt: string;
}

export interface ApiOrder {
  id: string;
  tenantId: string;
  customerId: string;
  folio: string;
  status: OrderStatus;
  eventStart: string;
  eventEnd: string;
  eventAddress: string;
  lat?: number | null;
  lng?: number | null;
  mapsUrl?: string | null;
  locationConfirmed?: boolean;
  locationConfirmedAt?: string | null;
  locationSource?: LocationSource;
  deliveryNotes?: string | null;
  subtotalAmount: DecimalString;
  shippingFee: DecimalString;
  maneuverFee: DecimalString;
  totalAmount: DecimalString;
  balanceDue: DecimalString;
  expiresAt?: string | null;
  customer?: ApiCustomer | null;
  items: ApiOrderItem[];
  packagesSnapshot?: OrderPackageSnapshot[] | null;
  fulfillments?: ApiFulfillment[];
  evidences?: ApiOrderEvidence[];
  createdAt?: string;
  updatedAt?: string;
}

export interface QuoteItemInput {
  productId: string;
  quantity: number;
}

export interface QuotePackageInput {
  packageId: string;
  quantity: number;
}

export interface QuoteRequest {
  items?: QuoteItemInput[];
  packages?: QuotePackageInput[];
  eventStart: string;
  eventEnd: string;
  postalCode?: string;
  neighborhood?: string;
  extraKm?: number;
  hasComplexManeuver?: boolean;
  nightDelivery?: boolean;
  shippingFeeOverride?: number;
  maneuverFeeOverride?: number;
}

export interface QuoteItemBreakdown {
  productId: string;
  productName: string;
  requestedQty: number;
  availableQty: number;
  unitPrice: number;
  lineTotal: number;
}

export interface StockShortageDetail {
  productId: string;
  productName: string;
  requested: number;
  available: number;
}

export interface QuoteResponse {
  quoteId: string;
  allAvailable: boolean;
  daysBilled: number;
  blockedFrom: string;
  blockedUntil: string;
  zoneName?: string | null;
  subtotalAmount: number;
  shippingFee: number;
  maneuverFee: number;
  totalAmount: number;
  items: QuoteItemBreakdown[];
  packages?: OrderPackageSnapshot[];
  shortages?: StockShortageDetail[];
}

export interface PreReserveRequest {
  waId: string;
  customerName: string;
  items?: QuoteItemInput[];
  packages?: QuotePackageInput[];
  eventStart: string;
  eventEnd: string;
  eventAddress: string;
  lat?: number;
  lng?: number;
  mapsUrl?: string;
  locationSource?: LocationSource;
  deliveryNotes?: string;
  postalCode?: string;
  neighborhood?: string;
  extraKm?: number;
  hasComplexManeuver?: boolean;
  nightDelivery?: boolean;
  shippingFeeOverride?: number;
  maneuverFeeOverride?: number;
  quoteId?: string;
  idempotencyKey: string;
}

export interface UpdateOrderLocationRequest {
  eventAddress?: string;
  lat?: number | null;
  lng?: number | null;
  mapsUrl?: string | null;
  deliveryNotes?: string | null;
  locationConfirmed?: boolean;
  locationSource?: LocationSource;
}

export interface SendOrderConfirmationResponse {
  sent: boolean;
  channel: 'whatsapp';
  mode: 'mock' | 'live';
  messagePreview: string;
}

export interface AssignOrderRequest {
  employeeId: string;
  vehicleId: string;
  scheduledAt: string;
  type?: FulfillmentType;
}

export interface UpdateOrderStatusRequest {
  status: OrderStatus;
  clientMutationId?: string;
  notes?: string;
  checklistData?: Record<string, unknown>;
  checklistStatus?: ChecklistStatus;
}

export interface CloseOrderDamageInput {
  productId: string;
  type: 'broken' | 'lost';
  quantity: number;
  evidenceFileKey?: string;
  notes?: string;
}

export interface CloseOrderRequest {
  damages?: CloseOrderDamageInput[];
  notes?: string;
}

export interface CreateEvidenceRequest {
  fulfillmentId?: string;
  fileKey: string;
  evidenceType: EvidenceType;
  capturedAt?: string;
  metadata?: Record<string, unknown>;
  clientMutationId?: string;
}

export type SupportedImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export interface UploadUrlRequest {
  mimeType: SupportedImageMimeType;
}

export interface UploadUrlResponse {
  fileKey: string;
  uploadUrl: string;
  expiresInSeconds: number;
}

export interface DownloadUrlResponse {
  downloadUrl: string;
  expiresInSeconds: number;
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'DUPLICATE_PACKAGE_ITEM'
  | 'PACKAGE_INACTIVE'
  | 'INVALID_DATE_RANGE'
  | 'INVALID_MIME_TYPE'
  | 'EMPTY_ITEMS'
  | 'UNAUTHORIZED'
  | 'INVALID_TOKEN'
  | 'INVALID_CREDENTIALS'
  | 'FORBIDDEN'
  | 'INVALID_SIGNATURE'
  | 'ORDER_NOT_FOUND'
  | 'PRODUCT_NOT_FOUND'
  | 'PACKAGE_NOT_FOUND'
  | 'FULFILLMENT_NOT_FOUND'
  | 'CUSTOMER_NOT_FOUND'
  | 'INSUFFICIENT_STOCK'
  | 'INVALID_TRANSITION'
  | 'INVALID_STATUS'
  | 'ORDER_EXPIRED'
  | 'NETWORK_OFFLINE'
  | 'NETWORK_ERROR';

export interface ApiErrorEnvelope {
  error: ApiErrorCode | string;
  message: string;
  details?: unknown;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode | string;
  readonly details?: unknown;

  constructor(status: number, code: ApiErrorCode | string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  draft: ['pre_reserved', 'cancelled'],
  pre_reserved: ['confirmed', 'cancelled', 'expired'],
  confirmed: ['assigned', 'cancelled'],
  assigned: ['loading', 'cancelled'],
  loading: ['in_route'],
  in_route: ['delivered'],
  delivered: ['in_pickup'],
  in_pickup: ['closed'],
  closed: [],
  expired: [],
  cancelled: [],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}
