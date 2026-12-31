export type UserRole = 'admin' | 'employee';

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

export type EvidenceType = 'delivery' | 'pickup' | 'damage';

export type OutboxStatus = 'pending' | 'syncing' | 'failed' | 'synced';

export type OutboxMutationType =
  | 'COMPLETE_LOADING'
  | 'START_ROUTE'
  | 'COMPLETE_DELIVERY'
  | 'START_PICKUP'
  | 'REPORT_PICKUP_DAMAGE'
  | 'UPLOAD_EVIDENCE';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatarInitials: string;
  active: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  secondaryPhone?: string;
  defaultAddress: string;
  notes?: string;
}

export interface Product {
  id: string;
  name: string;
  model: string;
  category: 'Sillas' | 'Mesas' | 'Mantelería' | 'Vajilla' | 'Toldos y Carpas';
  totalQty: number;
  damagedQty: number;
  missingQty: number;
  dailyPrice: number;
  bufferHours: number;
}

export interface PackageItem {
  productId: string;
  productName: string;
  quantity: number;
}

export interface RentalPackage {
  id: string;
  name: string;
  description: string;
  price: number;
  items: PackageItem[];
}

export interface ShippingZone {
  id: string;
  name: string;
  postalCodes: string[];
  baseFee: number;
  extraCharges: {
    label: string;
    amount: number;
  }[];
}

export interface Vehicle {
  id: string;
  plates: string;
  model: string;
  capacityLabel: string;
  defaultEmployeeId?: string;
  status: 'disponible' | 'en_ruta' | 'mantenimiento';
}

export interface OrderItem {
  id: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface ModificationRequest {
  id: string;
  requestedAt: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  originalItems: OrderItem[];
  proposedItems: OrderItem[];
  originalTotal: number;
  proposedTotal: number;
}

export interface Evidence {
  id: string;
  fulfillmentId: string;
  type: EvidenceType;
  label: string;
  notes?: string;
  timestamp: string;
  quantityAffected?: number;
  itemName?: string;
  localOnly?: boolean;
}

export interface DamageReportItem {
  id: string;
  productId: string;
  productName: string;
  kind: 'damaged' | 'missing';
  quantity: number;
  notes: string;
  hasPhoto: boolean;
}

export interface ChecklistItem {
  id: string;
  productId: string;
  name: string;
  expectedQty: number;
  checkedQty: number;
  done: boolean;
}

export interface Fulfillment {
  id: string;
  orderId: string;
  orderFolio: string;
  customerName: string;
  customerPhone: string;
  eventAddress: string;
  zoneName: string;
  lat: number;
  lng: number;
  taskType: 'delivery' | 'pickup';
  status: 'assigned' | 'loading' | 'in_route' | 'delivered' | 'in_pickup' | 'completed';
  vehicleId: string;
  employeeId: string;
  scheduledAt: string;
  scheduledTimeLabel: string;
  notes?: string;
  loadingChecklist: ChecklistItem[];
  deliveryChecklist: ChecklistItem[];
  pickupChecklist: ChecklistItem[];
  hasSignature: boolean;
  signedBy?: string;
  damageReports: DamageReportItem[];
  evidences: Evidence[];
  pendingSyncCount: number;
}

export interface Order {
  id: string;
  folio: string;
  customer: Customer;
  status: OrderStatus;
  createdAt: string;
  expiresAt?: string;
  blockedFrom: string;
  blockedUntil: string;
  eventDateLabel: string;
  eventTimeLabel: string;
  eventAddress: string;
  zoneName: string;
  lat: number;
  lng: number;
  items: OrderItem[];
  shippingFee: number;
  surcharges: number;
  surchargeNotes?: string;
  totalAmount: number;
  depositPaid: number;
  balanceDue: number;
  assignedEmployeeId?: string;
  assignedVehicleId?: string;
  modificationRequest?: ModificationRequest;
  escalated?: boolean;
  escalationNote?: string;
  evidences: Evidence[];
  damageReports: DamageReportItem[];
}

export interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  type: 'damage' | 'missing' | 'repair' | 'restock';
  quantityDelta: number;
  orderFolio?: string;
  reason: string;
  hasEvidence: boolean;
  createdAt: string;
  authorName: string;
}

export type AlertType =
  | 'pre_reservation'
  | 'expiring_soon'
  | 'modification'
  | 'escalated'
  | 'damage_report';

export interface AlertItem {
  id: string;
  type: AlertType;
  priority: 'alta' | 'media';
  title: string;
  description: string;
  orderId: string;
  orderFolio: string;
  timestamp: string;
  read: boolean;
}

export interface OutboxMutation {
  clientMutationId: string;
  type: OutboxMutationType;
  fulfillmentId: string;
  orderFolio: string;
  summary: string;
  payloadJson: string;
  localFileLabel: string | null;
  status: OutboxStatus;
  retryCount: number;
  createdAt: string;
}
