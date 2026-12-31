import { PersistedOutboxItem } from '../storage/outboxTypes';
import type {
  AlertItem,
  DamageReportItem,
  Fulfillment,
  InventoryLog,
  ModificationRequest,
  OrderStatus,
  OutboxMutation,
} from '../types';
import {
  ApiInventoryLog,
  ApiOrder,
  ApiOrderEvidence,
  ApiPackage,
  ApiProduct,
  ApiShippingZone,
  ApiUser,
  ApiVehicle,
  EvidenceType,
  LocationSource,
  OrderPackageSnapshot,
  UserRole,
  toMoneyNumber,
} from '../types/api';

export interface OrderDemoOverlay {
  modificationRequest?: ModificationRequest;
  escalated?: boolean;
  escalationNote?: string;
}

export interface UIUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarInitials: string;
  active: boolean;
  role: 'admin' | 'employee';
  apiRole: UserRole;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  isActive: boolean;
}

export interface UIProduct {
  id: string;
  name: string;
  category: string;
  model: string;
  totalQty: number;
  damagedQty: number;
  missingQty: number;
  dailyPrice: number;
  bufferHours: number;
  sku?: string | null;
  description?: string | null;
  extraDayRate?: number | null;
  active: boolean;
}

export interface UIPackageComponent {
  id?: string;
  productId: string;
  productName: string;
  qty: number;
  sku?: string | null;
  category?: string;
  dailyPrice?: number;
  totalQty?: number;
  active?: boolean;
}

export interface UIPackage {
  id: string;
  name: string;
  description: string;
  bundlePrice: number;
  active: boolean;
  components: UIPackageComponent[];
  createdAt?: string;
  updatedAt?: string;
}

export interface UIShippingZone {
  id: string;
  name: string;
  postalSummary: string;
  neighborhoodsSummary: string;
  flatFee: number;
  extraKmFee: number;
  maneuverFee: number;
  postalCodes: string[];
  neighborhoods: string[];
}

export type VehicleStatus = 'disponible' | 'en_ruta' | 'mantenimiento';

export interface UIVehicle {
  id: string;
  plates: string;
  model: string;
  capacityLabel: string;
  status: VehicleStatus;
  defaultDriverName?: string | null;
  defaultDriverId?: string | null;
  active: boolean;
}

export interface UIEvidenceItem {
  id: string;
  fulfillmentId: string;
  type: EvidenceType;
  label: string;
  itemName?: string;
  quantityAffected?: number;
  timestamp: string;
  notes?: string;
  localOnly?: boolean;
  fileKey?: string;
  previewUrl?: string;
}

export interface UIOrderItem {
  id: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface UIOrder {
  id: string;
  folio: string;
  customer: {
    id: string;
    name: string;
    phone: string;
    defaultAddress: string;
    notes?: string;
  };
  status: OrderStatus;
  createdAt: string;
  blockedFrom: string;
  blockedUntil: string;
  eventDateLabel: string;
  eventTimeLabel: string;
  eventAddress: string;
  zoneName: string;
  lat: number;
  lng: number;
  mapsUrl?: string | null;
  locationConfirmed: boolean;
  locationConfirmedAt?: string | null;
  locationSource: LocationSource;
  items: UIOrderItem[];
  packagesSnapshot: OrderPackageSnapshot[];
  shippingFee: number;
  surcharges: number;
  surchargeNotes?: string;
  totalAmount: number;
  depositPaid: number;
  balanceDue: number;
  expiresAt?: string;
  assignedEmployeeId?: string;
  assignedVehicleId?: string;
  modificationRequest?: ModificationRequest;
  escalated?: boolean;
  escalationNote?: string;
  evidences: UIEvidenceItem[];
  damageReports: DamageReportItem[];
  eventStart: string;
  eventEnd: string;
  isAnonymized: boolean;
  waId?: string | null;
  email?: string | null;
}

export interface UIChecklistItem {
  id: string;
  productId: string;
  name: string;
  expectedQty: number;
  checkedQty: number;
  done: boolean;
}

export interface UIFulfillment {
  id: string;
  orderId: string;
  orderFolio: string;
  customerName: string;
  customerPhone: string;
  eventAddress: string;
  zoneName: string;
  lat: number;
  lng: number;
  mapsUrl?: string | null;
  taskType: 'delivery' | 'pickup';
  status: Fulfillment['status'];
  vehicleId: string;
  employeeId: string;
  scheduledAt: string;
  scheduledTimeLabel: string;
  notes?: string;
  loadingChecklist: UIChecklistItem[];
  deliveryChecklist: UIChecklistItem[];
  pickupChecklist: UIChecklistItem[];
  hasSignature: boolean;
  signedBy?: string;
  damageReports: DamageReportItem[];
  evidences: UIEvidenceItem[];
  pendingSyncCount: number;
  checklistStatus: 'pending' | 'in_progress' | 'completed';
}

export interface UIOutboxMutation extends OutboxMutation {
  orderId: string;
  localPhotoUri?: string;
  errorMessage?: string;
  syncedAt?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function mapApiUser(api: ApiUser): UIUser {
  const active = api.isActive ?? true;
  return {
    id: api.id,
    name: api.name,
    email: api.email ?? '',
    phone: api.phone ?? 'Sin teléfono',
    avatarInitials: getInitials(api.name),
    active,
    role: api.role === 'employee' ? 'employee' : 'admin',
    apiRole: api.role,
    tenantId: api.tenantId,
    tenantName: api.tenant?.name ?? 'Mi Negocio',
    tenantSlug: api.tenant?.slug ?? '',
    isActive: active,
  };
}

export function mapApiProduct(api: ApiProduct): UIProduct {
  const extraRate =
    api.extraDayRate !== null && api.extraDayRate !== undefined
      ? toMoneyNumber(api.extraDayRate)
      : null;

  return {
    id: api.id,
    name: api.name,
    category: api.category,
    model: api.sku || api.description || api.category,
    totalQty: api.totalStock,
    damagedQty: api.damagedQty,
    missingQty: api.missingQty,
    dailyPrice: toMoneyNumber(api.dailyPrice),
    bufferHours: api.bufferHours,
    sku: api.sku,
    description: api.description,
    extraDayRate: extraRate,
    active: api.active,
  };
}

export function mapApiPackage(api: ApiPackage): UIPackage {
  return {
    id: api.id,
    name: api.name,
    description: api.description ?? '',
    bundlePrice: toMoneyNumber(api.dailyPrice),
    active: api.active,
    createdAt: api.createdAt,
    updatedAt: api.updatedAt,
    components: (api.items ?? []).map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.product?.name ?? `Producto ${item.productId.slice(0, 6)}`,
      qty: item.quantity,
      sku: item.product?.sku ?? null,
      category: item.product?.category,
      dailyPrice: item.product ? toMoneyNumber(item.product.dailyPrice) : undefined,
      totalQty: item.product?.totalQty,
      active: item.product?.active,
    })),
  };
}

export function mapApiShippingZone(api: ApiShippingZone): UIShippingZone {
  return {
    id: api.id,
    name: api.name,
    postalSummary: api.postalCodes.length > 0 ? api.postalCodes.join(', ') : 'Sin CP asignado',
    neighborhoodsSummary:
      api.neighborhoods.length > 0 ? api.neighborhoods.join(', ') : 'Cobertura general',
    flatFee: toMoneyNumber(api.flatFee),
    extraKmFee: toMoneyNumber(api.extraKmFee),
    maneuverFee: toMoneyNumber(api.maneuverFee),
    postalCodes: api.postalCodes,
    neighborhoods: api.neighborhoods,
  };
}

export function mapApiVehicle(
  api: ApiVehicle,
  orders: ApiOrder[],
  statusOverrides: Record<string, VehicleStatus>
): UIVehicle {
  const override = statusOverrides[api.id];
  const inUse = orders.some(
    (o) =>
      ['loading', 'in_route', 'in_pickup'].includes(o.status) &&
      (o.fulfillments ?? []).some((f) => f.vehicleId === api.id)
  );

  return {
    id: api.id,
    plates: api.plates,
    model: api.model,
    capacityLabel: api.capacityNotes || 'Sin notas de capacidad',
    status: override ?? (inUse ? 'en_ruta' : 'disponible'),
    defaultDriverName: api.defaultDriver?.name ?? null,
    defaultDriverId: api.defaultDriverId ?? null,
    active: api.active ?? true,
  };
}

function formatShortDateLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Por confirmar';
  const now = new Date();
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (sameDay) return 'Hoy';
  return date.toLocaleDateString('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function formatTimeRangeLabel(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 'Horario por confirmar';
  const fmt = (d: Date) =>
    d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${fmt(s)} – ${fmt(e)}`;
}

function guessZoneName(address: string, zones: ApiShippingZone[]): string {
  const lower = address.toLowerCase();
  const matched = zones.find(
    (z) =>
      z.neighborhoods.some((n) => lower.includes(n.toLowerCase())) ||
      z.postalCodes.some((cp) => lower.includes(cp))
  );
  return matched?.name ?? zones[0]?.name ?? 'Zona metropolitana';
}

function mapEvidence(ev: ApiOrderEvidence, fulfillmentIdFallback: string): UIEvidenceItem {
  const meta = ev.metadata ?? {};
  const label =
    typeof meta.label === 'string' && meta.label.trim()
      ? meta.label
      : ev.evidenceType === 'delivery'
        ? 'Evidencia de entrega'
        : ev.evidenceType === 'pickup'
          ? 'Evidencia de recolección'
          : 'Evidencia de daño / merma';

  return {
    id: ev.id,
    fulfillmentId: ev.fulfillmentId ?? fulfillmentIdFallback,
    type: ev.evidenceType,
    label,
    itemName: typeof meta.itemName === 'string' ? meta.itemName : undefined,
    quantityAffected:
      typeof meta.quantityAffected === 'number' ? meta.quantityAffected : undefined,
    timestamp: ev.capturedAt,
    notes: typeof meta.notes === 'string' ? meta.notes : undefined,
    fileKey: ev.fileKey,
    localOnly: ev.fileKey.startsWith('local://'),
  };
}

export function mapApiOrder(
  api: ApiOrder,
  zones: ApiShippingZone[],
  damageDraftsByOrder: Record<string, DamageReportItem[]>,
  overlaysByFolio: Record<string, OrderDemoOverlay>
): UIOrder {
  const totalAmount = toMoneyNumber(api.totalAmount);
  const balanceDue = toMoneyNumber(api.balanceDue);
  const depositPaid = Math.max(0, totalAmount - balanceDue);
  const primaryFulfillment = api.fulfillments?.[0];
  const mappedEvidences = (api.evidences ?? []).map((ev) =>
    mapEvidence(ev, primaryFulfillment?.id ?? api.id)
  );

  const mappedItems: UIOrderItem[] = api.items.map((item) => ({
    id: item.id,
    productId: item.productId,
    name: item.product?.name ?? `Producto ${item.productId}`,
    quantity: item.quantity,
    unitPrice: toMoneyNumber(item.unitPrice),
  }));

  const overlay = overlaysByFolio[api.folio] ?? overlaysByFolio[api.id];
  const maxBuffer = Math.max(
    4,
    ...api.items.map((i) => i.product?.bufferHours ?? 4)
  );
  const startMs = Date.parse(api.eventStart);
  const endMs = Date.parse(api.eventEnd);
  const blockedFrom = Number.isFinite(startMs)
    ? new Date(startMs - maxBuffer * 3600_000).toISOString()
    : api.eventStart;
  const blockedUntil = Number.isFinite(endMs)
    ? new Date(endMs + maxBuffer * 3600_000).toISOString()
    : api.eventEnd;

  const extraDamages = damageDraftsByOrder[api.id] ?? [];
  const seededDamages: DamageReportItem[] = (api.evidences ?? [])
    .filter((ev) => ev.evidenceType === 'damage')
    .map((ev) => {
      const meta = ev.metadata ?? {};
      const itemName =
        typeof meta.itemName === 'string'
          ? meta.itemName
          : api.items[0]?.product?.name ?? 'Mobiliario';
      const productId =
        typeof meta.productId === 'string'
          ? meta.productId
          : api.items.find((i) => i.product?.name === itemName)?.productId ??
            api.items[0]?.productId ??
            'prod-1';
      const kind: DamageReportItem['kind'] = meta.damageType === 'lost' ? 'missing' : 'damaged';
      return {
        id: `dr-ev-${ev.id}`,
        productId,
        productName: itemName,
        kind,
        quantity: typeof meta.quantityAffected === 'number' ? meta.quantityAffected : 1,
        notes:
          typeof meta.notes === 'string'
            ? meta.notes
            : 'Incidencia documentada con evidencia fotográfica.',
        hasPhoto: true,
      };
    })
    // Evitar duplicados cuando la misma incidencia ya está en damageDraftsByOrder
    .filter(
      (sd) =>
        !extraDamages.some(
          (ed) =>
            ed.productId === sd.productId &&
            ed.kind === sd.kind &&
            ed.quantity === sd.quantity &&
            ed.notes === sd.notes
        )
    );

  const combinedDamages = [...extraDamages, ...seededDamages];

  return {
    id: api.id,
    folio: api.folio,
    customer: {
      id: api.customer?.id ?? api.customerId,
      name: api.customer?.name ?? 'Cliente',
      phone:
        api.customer?.phone ??
        (api.customer?.isAnonymized ? 'Anonimizado (ARCO)' : 'Sin teléfono'),
      defaultAddress: api.eventAddress,
      notes: api.deliveryNotes ?? undefined,
    },
    status: api.status,
    createdAt: api.createdAt ?? api.eventStart,
    blockedFrom,
    blockedUntil,
    eventDateLabel: formatShortDateLabel(api.eventStart),
    eventTimeLabel: formatTimeRangeLabel(api.eventStart, api.eventEnd),
    eventAddress: api.eventAddress,
    zoneName: guessZoneName(api.eventAddress, zones),
    lat: api.lat ?? 20.6767,
    lng: api.lng ?? -103.3475,
    mapsUrl: api.mapsUrl ?? null,
    locationConfirmed: Boolean(api.locationConfirmed),
    locationConfirmedAt: api.locationConfirmedAt ?? null,
    locationSource: api.locationSource ?? 'text_only',
    items: mappedItems,
    packagesSnapshot: api.packagesSnapshot ?? [],
    shippingFee: toMoneyNumber(api.shippingFee),
    surcharges: toMoneyNumber(api.maneuverFee),
    surchargeNotes: api.deliveryNotes ?? undefined,
    totalAmount,
    depositPaid,
    balanceDue,
    expiresAt: api.expiresAt ?? undefined,
    assignedEmployeeId: primaryFulfillment?.employeeId ?? undefined,
    assignedVehicleId: primaryFulfillment?.vehicleId ?? undefined,
    modificationRequest: overlay?.modificationRequest,
    escalated: overlay?.escalated,
    escalationNote: overlay?.escalationNote,
    evidences: mappedEvidences,
    damageReports: combinedDamages,
    eventStart: api.eventStart,
    eventEnd: api.eventEnd,
    isAnonymized: api.customer?.isAnonymized ?? false,
    waId: api.customer?.waId ?? null,
    email: api.customer?.email ?? null,
  };
}

export interface LocalChecklistOverrides {
  loadingDone?: Record<string, boolean>;
  deliveryDone?: Record<string, boolean>;
  pickupDone?: Record<string, boolean>;
  pickupQty?: Record<string, number>;
  signedBy?: string;
  hasSignature?: boolean;
}

export function mapFulfillmentsFromOrders(
  orders: UIOrder[],
  apiOrders: ApiOrder[],
  currentUser: UIUser | null,
  checklistOverrides: Record<string, LocalChecklistOverrides>,
  outbox: PersistedOutboxItem[]
): UIFulfillment[] {
  const result: UIFulfillment[] = [];

  for (const apiOrder of apiOrders) {
    const uiOrder = orders.find((o) => o.id === apiOrder.id);
    if (!uiOrder) continue;

    const fulfillments = apiOrder.fulfillments ?? [];
    const primary = fulfillments[0];
    const hasRouteRelevantStatus = [
      'assigned',
      'loading',
      'in_route',
      'delivered',
      'in_pickup',
    ].includes(apiOrder.status);

    if (!primary && !hasRouteRelevantStatus) continue;

    const fulfillmentId = primary?.id ?? `ful-${apiOrder.id}`;
    const isEmployeeScoped =
      currentUser?.apiRole === 'employee' &&
      primary?.employeeId &&
      primary.employeeId !== currentUser.id;
    if (isEmployeeScoped) continue;

    const overrides = checklistOverrides[fulfillmentId] ?? {};
    const persistedLoaded =
      (primary?.checklistData?.loadedItems as Record<string, boolean> | undefined) ?? {};

    const taskType: UIFulfillment['taskType'] =
      apiOrder.status === 'in_pickup' ||
      apiOrder.status === 'delivered' ||
      primary?.type === 'pickup'
        ? 'pickup'
        : 'delivery';

    const status: UIFulfillment['status'] =
      apiOrder.status === 'assigned'
        ? 'assigned'
        : apiOrder.status === 'loading'
          ? 'loading'
          : apiOrder.status === 'in_route'
            ? 'in_route'
            : apiOrder.status === 'delivered'
              ? 'delivered'
              : apiOrder.status === 'in_pickup'
                ? primary?.checklistStatus === 'completed'
                  ? 'completed'
                  : 'in_pickup'
                : 'completed';

    const loadingChecklist: UIChecklistItem[] = uiOrder.items.map((item) => ({
      id: `lc-${fulfillmentId}-${item.productId}`,
      productId: item.productId,
      name: item.name,
      expectedQty: item.quantity,
      checkedQty: item.quantity,
      done:
        overrides.loadingDone?.[item.productId] ??
        persistedLoaded[item.productId] ??
        ['in_route', 'delivered', 'in_pickup', 'closed'].includes(apiOrder.status),
    }));

    const deliveryChecklist: UIChecklistItem[] = uiOrder.items.map((item) => ({
      id: `dc-${fulfillmentId}-${item.productId}`,
      productId: item.productId,
      name: item.name,
      expectedQty: item.quantity,
      checkedQty: item.quantity,
      done:
        overrides.deliveryDone?.[item.productId] ??
        ['delivered', 'in_pickup', 'closed'].includes(apiOrder.status),
    }));

    const pickupChecklist: UIChecklistItem[] = uiOrder.items.map((item) => ({
      id: `pc-${fulfillmentId}-${item.productId}`,
      productId: item.productId,
      name: item.name,
      expectedQty: item.quantity,
      checkedQty: overrides.pickupQty?.[item.productId] ?? item.quantity,
      done: overrides.pickupDone?.[item.productId] ?? apiOrder.status === 'closed',
    }));

    const scheduledAt = primary?.scheduledAt ?? apiOrder.eventStart;
    const schedDate = new Date(scheduledAt);
    const scheduledTimeLabel = Number.isNaN(schedDate.getTime())
      ? 'Por confirmar'
      : schedDate.toLocaleTimeString('es-MX', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });

    const pendingForOrder = outbox.filter(
      (m) =>
        m.orderId === apiOrder.id &&
        (m.status === 'queued' || m.status === 'error' || m.status === 'syncing')
    ).length;

    result.push({
      id: fulfillmentId,
      orderId: apiOrder.id,
      orderFolio: apiOrder.folio,
      customerName: uiOrder.customer.name,
      customerPhone: uiOrder.customer.phone,
      eventAddress: uiOrder.eventAddress,
      zoneName: uiOrder.zoneName,
      lat: uiOrder.lat,
      lng: uiOrder.lng,
      mapsUrl: uiOrder.mapsUrl ?? null,
      taskType,
      status,
      vehicleId: primary?.vehicleId ?? 'veh-1',
      employeeId: primary?.employeeId ?? currentUser?.id ?? 'usr-emp-1',
      scheduledAt,
      scheduledTimeLabel,
      notes: apiOrder.deliveryNotes ?? undefined,
      loadingChecklist,
      deliveryChecklist,
      pickupChecklist,
      hasSignature:
        overrides.hasSignature ??
        (apiOrder.status === 'delivered' || apiOrder.status === 'in_pickup'),
      signedBy: overrides.signedBy ?? uiOrder.customer.name,
      damageReports: uiOrder.damageReports,
      evidences: uiOrder.evidences,
      pendingSyncCount: pendingForOrder,
      checklistStatus: primary?.checklistStatus ?? 'pending',
    });
  }

  return result;
}

export function mapPersistedOutboxItem(item: PersistedOutboxItem): UIOutboxMutation {
  const statusMap: Record<PersistedOutboxItem['status'], OutboxMutation['status']> = {
    queued: 'pending',
    syncing: 'syncing',
    synced: 'synced',
    error: 'failed',
  };

  const mappedType: OutboxMutation['type'] =
    item.kind === 'UPLOAD_EVIDENCE'
      ? 'UPLOAD_EVIDENCE'
      : (item.payload as { status?: string }).status === 'in_route'
        ? 'COMPLETE_LOADING'
        : (item.payload as { status?: string }).status === 'delivered'
          ? 'COMPLETE_DELIVERY'
          : (item.payload as { status?: string }).status === 'in_pickup'
            ? 'REPORT_PICKUP_DAMAGE'
            : 'COMPLETE_LOADING';

  return {
    clientMutationId: item.clientMutationId,
    type: mappedType,
    fulfillmentId: item.fulfillmentId ?? item.orderId,
    orderId: item.orderId,
    orderFolio: item.orderFolio,
    summary: item.summary,
    payloadJson: JSON.stringify(item.payload),
    localFileLabel: item.localPhotoUri
      ? item.localPhotoUri.split('/').pop()?.slice(0, 38) ?? 'evidencia.jpg'
      : null,
    localPhotoUri: item.localPhotoUri,
    status: statusMap[item.status],
    retryCount: item.retryCount,
    errorMessage: item.errorMessage,
    createdAt: item.createdAt,
    syncedAt: item.syncedAt,
  };
}

export function mapInventoryLogs(
  logs: ApiInventoryLog[],
  products: UIProduct[],
  users: UIUser[]
): InventoryLog[] {
  return logs.map((log) => {
    const prod = products.find((p) => p.id === log.productId);
    const author = users.find((u) => u.id === log.createdBy);
    const mappedType: InventoryLog['type'] =
      log.type === 'broken' ? 'damage' : log.type === 'lost' ? 'missing' : 'repair';
    const delta = log.type === 'broken' || log.type === 'lost' ? -log.quantity : log.quantity;
    const date = new Date(log.createdAt);
    const label = Number.isNaN(date.getTime())
      ? log.createdAt
      : date.toLocaleString('es-MX', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });

    return {
      id: log.id,
      productId: log.productId,
      productName: prod?.name ?? 'Producto',
      type: mappedType,
      quantityDelta: delta,
      reason:
        log.notes ??
        (log.type === 'restocked'
          ? 'Reabastecimiento de inventario'
          : log.type === 'repaired'
            ? 'Reingreso tras reparación'
            : 'Ajuste de merma'),
      hasEvidence: Boolean(log.evidenceFileKey),
      createdAt: label,
      authorName: author?.name ?? 'Operación',
    };
  });
}

export function buildAlertsFromOrders(
  orders: UIOrder[],
  readAlertIds: Set<string>
): AlertItem[] {
  const alerts: AlertItem[] = [];

  for (const order of orders) {
    if (order.status === 'pre_reserved') {
      const expiringSoon =
        order.expiresAt && Date.parse(order.expiresAt) - Date.now() < 60 * 60_000;
      const alertId = `al-pr-${order.id}`;
      alerts.push({
        id: alertId,
        type: expiringSoon ? 'expiring_soon' : 'pre_reservation',
        priority: expiringSoon ? 'alta' : 'media',
        title: expiringSoon ? 'Pre-reserva por vencer' : 'Nueva pre-reserva por validar',
        description: `${order.folio} · ${order.customer.name} ($${order.totalAmount.toLocaleString('es-MX')} MXN). Valida anticipo o cancela.`,
        orderId: order.id,
        orderFolio: order.folio,
        timestamp: order.createdAt,
        read: readAlertIds.has(alertId),
      });
    }

    if (order.modificationRequest?.status === 'pending') {
      const alertId = `al-mod-${order.id}`;
      alerts.push({
        id: alertId,
        type: 'modification',
        priority: 'alta',
        title: 'Solicitud de modificación pendiente',
        description: `${order.folio} · ${order.customer.name} · ${order.modificationRequest.reason}`,
        orderId: order.id,
        orderFolio: order.folio,
        timestamp: order.modificationRequest.requestedAt,
        read: readAlertIds.has(alertId),
      });
    }

    if (order.status === 'in_pickup') {
      const alertId = `al-dmg-${order.id}`;
      alerts.push({
        id: alertId,
        type: 'damage_report',
        priority: 'alta',
        title: 'Recolección lista para revisión y cierre',
        description: `${order.folio} · ${order.damageReports.length} incidencia(s) registrada(s). Revisa y cierra el pedido.`,
        orderId: order.id,
        orderFolio: order.folio,
        timestamp: order.createdAt,
        read: readAlertIds.has(alertId),
      });
    }

    if (order.escalated) {
      const alertId = `al-esc-${order.id}`;
      alerts.push({
        id: alertId,
        type: 'escalated',
        priority: 'alta',
        title: 'Caso escalado a atención humana',
        description: `${order.folio} · ${order.escalationNote ?? 'Requiere seguimiento de administrador.'}`,
        orderId: order.id,
        orderFolio: order.folio,
        timestamp: order.createdAt,
        read: readAlertIds.has(alertId),
      });
    }
  }

  return alerts;
}
