import { apiClient } from './apiClient';
import {
  ApiCustomer,
  ApiFulfillment,
  ApiInventoryLog,
  ApiOrder,
  ApiOrderEvidence,
  ApiOrderItem,
  ApiPackage,
  ApiPackageItem,
  ApiProduct,
  ApiShippingZone,
  ApiUser,
  ApiVehicle,
  AssignOrderRequest,
  AuthResponse,
  CloseOrderRequest,
  CreateEvidenceRequest,
  CreatePackageRequest,
  CreateProductRequest,
  CreateShippingZoneRequest,
  CreateUserRequest,
  CreateVehicleRequest,
  DownloadUrlResponse,
  EvidenceType,
  HealthResponse,
  InventoryAdjustRequest,
  InventoryAdjustResponse,
  LocationSource,
  LoginRequest,
  OrderPackageItemSnapshot,
  OrderPackageSnapshot,
  OrderStatus,
  PreReserveRequest,
  QuoteItemBreakdown,
  QuoteRequest,
  QuoteResponse,
  RefreshResponse,
  RegisterBusinessRequest,
  SendOrderConfirmationResponse,
  StockShortageDetail,
  SupportedImageMimeType,
  TenantSettings,
  UpdateOrderLocationRequest,
  UpdateOrderStatusRequest,
  UpdatePackageRequest,
  UpdateProductRequest,
  UpdateTenantSettingsRequest,
  UploadUrlResponse,
  UserRole,
} from '../types/api';

type AnyRecord = Record<string, unknown>;

function unwrapKey<T>(data: unknown, key: string): T {
  if (data && typeof data === 'object' && key in (data as AnyRecord)) {
    return (data as AnyRecord)[key] as T;
  }
  return data as T;
}

function normalizeUser(raw: unknown): ApiUser {
  const u = (raw ?? {}) as AnyRecord;
  return {
    id: String(u.id ?? ''),
    tenantId: String(u.tenantId ?? ''),
    name: String(u.name ?? ''),
    email: String(u.email ?? ''),
    role: (u.role as UserRole) ?? 'employee',
    phone: (u.phone as string | null | undefined) ?? null,
    isActive: typeof u.isActive === 'boolean' ? u.isActive : typeof u.active === 'boolean' ? u.active : true,
    fcmToken: (u.fcmToken as string | null | undefined) ?? null,
    tenant: (u.tenant as ApiUser['tenant']) ?? null,
  };
}

function normalizeProduct(raw: unknown): ApiProduct {
  const p = (raw ?? {}) as AnyRecord;
  return {
    id: String(p.id ?? ''),
    tenantId: String(p.tenantId ?? ''),
    name: String(p.name ?? ''),
    sku: (p.sku as string | null | undefined) ?? null,
    category: String(p.category ?? 'General'),
    description: (p.description as string | null | undefined) ?? null,
    totalStock: Number(p.totalStock ?? p.totalQty ?? 0),
    damagedQty: Number(p.damagedQty ?? 0),
    missingQty: Number(p.missingQty ?? 0),
    dailyPrice: String(p.dailyPrice ?? '0.00'),
    extraDayRate:
      p.extraDayRate !== undefined && p.extraDayRate !== null ? String(p.extraDayRate) : null,
    bufferHours: Number(p.bufferHours ?? 4),
    active: typeof p.active === 'boolean' ? p.active : true,
    createdAt: p.createdAt ? String(p.createdAt) : undefined,
    updatedAt: p.updatedAt ? String(p.updatedAt) : undefined,
  };
}

function normalizePackageItem(raw: unknown): ApiPackageItem {
  const it = (raw ?? {}) as AnyRecord;
  const prod = it.product as AnyRecord | undefined;
  return {
    id: String(it.id ?? ''),
    tenantId: String(it.tenantId ?? ''),
    packageId: String(it.packageId ?? ''),
    productId: String(it.productId ?? ''),
    quantity: Number(it.quantity ?? 0),
    product: prod
      ? {
          id: String(prod.id ?? ''),
          sku: (prod.sku as string | null | undefined) ?? null,
          name: String(prod.name ?? ''),
          category: String(prod.category ?? 'General'),
          dailyPrice: String(prod.dailyPrice ?? '0.00'),
          totalQty: Number(prod.totalQty ?? prod.totalStock ?? 0),
          active: typeof prod.active === 'boolean' ? prod.active : true,
        }
      : undefined,
  };
}

function normalizePackage(raw: unknown): ApiPackage {
  const pkg = (raw ?? {}) as AnyRecord;
  const rawItems = Array.isArray(pkg.items) ? pkg.items : [];
  return {
    id: String(pkg.id ?? ''),
    tenantId: String(pkg.tenantId ?? ''),
    name: String(pkg.name ?? ''),
    description: (pkg.description as string | null | undefined) ?? null,
    dailyPrice: String(pkg.dailyPrice ?? '0.00'),
    active: typeof pkg.active === 'boolean' ? pkg.active : true,
    createdAt: String(pkg.createdAt ?? new Date().toISOString()),
    updatedAt: String(pkg.updatedAt ?? new Date().toISOString()),
    items: rawItems.map(normalizePackageItem),
  };
}

function normalizeCustomer(raw: unknown): ApiCustomer {
  const c = (raw ?? {}) as AnyRecord;
  const waId = (c.waId as string | null | undefined) ?? null;
  const secondaryPhone = (c.secondaryPhone as string | null | undefined) ?? null;
  return {
    id: String(c.id ?? ''),
    tenantId: String(c.tenantId ?? ''),
    waId,
    name: String(c.name ?? waId ?? 'Cliente'),
    phone: (c.phone as string | null | undefined) ?? secondaryPhone ?? waId,
    email: (c.email as string | null | undefined) ?? null,
    isAnonymized: Boolean(c.isAnonymized),
    createdAt: c.createdAt ? String(c.createdAt) : undefined,
  };
}

function normalizeEvidence(raw: unknown, fallbackOrderId: string): ApiOrderEvidence {
  const ev = (raw ?? {}) as AnyRecord;
  const damageNotes = (ev.damageNotes as string | null | undefined) ?? null;
  const existingMeta = (ev.metadata as Record<string, unknown> | null | undefined) ?? null;
  return {
    id: String(ev.id ?? ''),
    orderId: String(ev.orderId ?? fallbackOrderId),
    fulfillmentId: (ev.fulfillmentId as string | null | undefined) ?? null,
    fileKey: String(ev.fileKey ?? ''),
    evidenceType: (ev.evidenceType ?? ev.type ?? 'delivery') as EvidenceType,
    uploadedBy: (ev.uploadedBy as string | null | undefined) ?? null,
    metadata: existingMeta ?? (damageNotes ? { notes: damageNotes } : null),
    capturedAt: String(ev.capturedAt ?? ev.createdAt ?? new Date().toISOString()),
  };
}

function normalizeFulfillment(raw: unknown): ApiFulfillment {
  const f = (raw ?? {}) as AnyRecord;
  return {
    id: String(f.id ?? ''),
    orderId: String(f.orderId ?? ''),
    employeeId: (f.employeeId as string | null | undefined) ?? null,
    vehicleId: (f.vehicleId as string | null | undefined) ?? null,
    type: (f.type as ApiFulfillment['type']) ?? 'delivery',
    scheduledAt: String(f.scheduledAt ?? new Date().toISOString()),
    startedAt: (f.startedAt as string | null | undefined) ?? null,
    completedAt: (f.completedAt as string | null | undefined) ?? null,
    checklistStatus: (f.checklistStatus as ApiFulfillment['checklistStatus']) ?? 'pending',
    checklistData: (f.checklistData as Record<string, unknown> | null | undefined) ?? null,
    employee: f.employee
      ? {
          id: String((f.employee as AnyRecord).id ?? ''),
          name: String((f.employee as AnyRecord).name ?? ''),
          email: String((f.employee as AnyRecord).email ?? ''),
          phone: ((f.employee as AnyRecord).phone as string | null | undefined) ?? null,
        }
      : null,
    vehicle: f.vehicle
      ? {
          id: String((f.vehicle as AnyRecord).id ?? ''),
          plates: String((f.vehicle as AnyRecord).plates ?? ''),
          model: String((f.vehicle as AnyRecord).model ?? ''),
        }
      : null,
  };
}

function normalizePackageSnapshot(raw: unknown): OrderPackageSnapshot {
  const pkg = (raw ?? {}) as AnyRecord;
  const rawItems = Array.isArray(pkg.items) ? pkg.items : [];
  const items: OrderPackageItemSnapshot[] = rawItems.map((it) => {
    const item = (it ?? {}) as AnyRecord;
    return {
      productId: String(item.productId ?? ''),
      productName: String(item.productName ?? ''),
      quantityPerPackage: Number(item.quantityPerPackage ?? 0),
      totalQuantity: Number(item.totalQuantity ?? 0),
      availableQty: Number(item.availableQty ?? 0),
      isAvailable: item.isAvailable !== false,
    };
  });
  return {
    packageId: String(pkg.packageId ?? ''),
    packageName: String(pkg.packageName ?? ''),
    quantity: Number(pkg.quantity ?? 1),
    unitPrice: Number(pkg.unitPrice ?? 0),
    lineTotal: Number(pkg.lineTotal ?? 0),
    isAvailable: pkg.isAvailable !== false,
    items,
  };
}

function normalizeOrder(raw: unknown): ApiOrder {
  const o = (raw ?? {}) as AnyRecord;
  const id = String(o.id ?? '');
  const rawFolio = o.folio;
  const folio =
    typeof rawFolio === 'number'
      ? `SA-${rawFolio}`
      : String(rawFolio ?? id.slice(0, 8));

  const rawItems = Array.isArray(o.items) ? o.items : [];
  const items: ApiOrderItem[] = rawItems.map((it) => {
    const item = (it ?? {}) as AnyRecord;
    return {
      id: String(item.id ?? ''),
      orderId: String(item.orderId ?? id),
      productId: String(item.productId ?? ''),
      quantity: Number(item.quantity ?? 0),
      unitPrice: String(item.unitPrice ?? '0.00'),
      product: item.product ? normalizeProduct(item.product) : null,
    };
  });

  const rawFulfillments = Array.isArray(o.fulfillments) ? o.fulfillments : [];
  const fulfillments = rawFulfillments.map(normalizeFulfillment);

  const nestedEvidences: ApiOrderEvidence[] = rawFulfillments.flatMap((rf) => {
    const evs = (rf as AnyRecord)?.evidences;
    return Array.isArray(evs) ? evs.map((ev) => normalizeEvidence(ev, id)) : [];
  });
  const topEvidences: ApiOrderEvidence[] = Array.isArray(o.evidences)
    ? o.evidences.map((ev) => normalizeEvidence(ev, id))
    : [];

  const rawPackagesSnapshot = Array.isArray(o.packagesSnapshot)
    ? o.packagesSnapshot.map(normalizePackageSnapshot)
    : null;

  return {
    id,
    tenantId: String(o.tenantId ?? ''),
    customerId: String(o.customerId ?? ''),
    folio,
    status: (o.status as OrderStatus) ?? 'draft',
    eventStart: String(o.eventStart ?? new Date().toISOString()),
    eventEnd: String(o.eventEnd ?? new Date().toISOString()),
    eventAddress: String(o.eventAddress ?? ''),
    lat: typeof o.lat === 'number' ? o.lat : null,
    lng: typeof o.lng === 'number' ? o.lng : null,
    mapsUrl: (o.mapsUrl as string | null | undefined) ?? null,
    locationConfirmed: Boolean(o.locationConfirmed),
    locationConfirmedAt: (o.locationConfirmedAt as string | null | undefined) ?? null,
    locationSource: (o.locationSource as LocationSource | undefined) ?? 'text_only',
    deliveryNotes: (o.deliveryNotes as string | null | undefined) ?? null,
    subtotalAmount: String(o.subtotalAmount ?? '0.00'),
    shippingFee: String(o.shippingFee ?? '0.00'),
    maneuverFee: String(o.maneuverFee ?? '0.00'),
    totalAmount: String(o.totalAmount ?? '0.00'),
    balanceDue: String(o.balanceDue ?? '0.00'),
    expiresAt: (o.expiresAt as string | null | undefined) ?? null,
    customer: o.customer ? normalizeCustomer(o.customer) : null,
    items,
    packagesSnapshot: rawPackagesSnapshot,
    fulfillments,
    evidences: topEvidences.length > 0 ? topEvidences : nestedEvidences,
    createdAt: o.createdAt ? String(o.createdAt) : undefined,
    updatedAt: o.updatedAt ? String(o.updatedAt) : undefined,
  };
}

function normalizeQuote(raw: unknown): QuoteResponse {
  const q = (raw ?? {}) as AnyRecord;
  const rawItems = Array.isArray(q.items) ? q.items : [];
  const items: QuoteItemBreakdown[] = rawItems.map((it) => {
    const item = (it ?? {}) as AnyRecord;
    return {
      productId: String(item.productId ?? ''),
      productName: String(item.productName ?? ''),
      requestedQty: Number(item.requestedQty ?? item.quantity ?? 0),
      availableQty: Number(item.availableQty ?? 0),
      unitPrice: Number(item.unitPrice ?? 0),
      lineTotal: Number(item.lineTotal ?? 0),
    };
  });

  const packages: OrderPackageSnapshot[] = Array.isArray(q.packages)
    ? q.packages.map(normalizePackageSnapshot)
    : [];

  const existingShortages = Array.isArray(q.shortages)
    ? (q.shortages as StockShortageDetail[])
    : undefined;
  const itemShortages: StockShortageDetail[] = rawItems
    .filter((it) => (it as AnyRecord)?.isAvailable === false)
    .map((it) => {
      const item = it as AnyRecord;
      return {
        productId: String(item.productId ?? ''),
        productName: String(item.productName ?? ''),
        requested: Number(item.requestedQty ?? item.quantity ?? 0),
        available: Number(item.availableQty ?? 0),
      };
    });
  const pkgShortages: StockShortageDetail[] = packages.flatMap((pkg) =>
    pkg.items
      .filter((it) => !it.isAvailable)
      .map((it) => ({
        productId: it.productId,
        productName: `${it.productName} (${pkg.packageName})`,
        requested: it.totalQuantity,
        available: it.availableQty,
      }))
  );
  const computedShortages = existingShortages ?? [...itemShortages, ...pkgShortages];

  return {
    quoteId: String(q.quoteId ?? ''),
    allAvailable: Boolean(q.allAvailable),
    daysBilled: Number(q.daysBilled ?? 1),
    blockedFrom: String(q.blockedFrom ?? ''),
    blockedUntil: String(q.blockedUntil ?? ''),
    zoneName: (q.zoneName as string | null | undefined) ?? null,
    subtotalAmount: Number(q.subtotalAmount ?? 0),
    shippingFee: Number(q.shippingFee ?? 0),
    maneuverFee: Number(q.maneuverFee ?? 0),
    totalAmount: Number(q.totalAmount ?? 0),
    items,
    packages,
    shortages: computedShortages.length > 0 ? computedShortages : undefined,
  };
}

function normalizeInventoryLog(raw: unknown): ApiInventoryLog {
  const l = (raw ?? {}) as AnyRecord;
  return {
    id: String(l.id ?? ''),
    tenantId: String(l.tenantId ?? ''),
    productId: String(l.productId ?? ''),
    type: (l.type as ApiInventoryLog['type']) ?? 'restocked',
    quantity: Number(l.quantity ?? 0),
    notes: (l.notes as string | null | undefined) ?? null,
    evidenceFileKey: (l.evidenceFileKey as string | null | undefined) ?? null,
    createdBy: (l.createdBy ?? l.responsibleUserId ?? null) as string | null,
    createdAt: String(l.createdAt ?? new Date().toISOString()),
  };
}

async function hydrateOrderIfNeeded(rawOrder: unknown): Promise<ApiOrder> {
  const unwrapped = unwrapKey<AnyRecord>(rawOrder, 'order');
  if (unwrapped && typeof unwrapped === 'object' && Array.isArray(unwrapped.items)) {
    return normalizeOrder(unwrapped);
  }
  const orderId = String(unwrapped?.id ?? '');
  if (orderId) {
    return ordersApi.getById(orderId);
  }
  return normalizeOrder(unwrapped);
}

export const healthApi = {
  check(): Promise<HealthResponse> {
    return apiClient.request<HealthResponse>('/health', {
      method: 'GET',
      auth: false,
      timeoutMs: 4000,
    });
  },
};

export const authApi = {
  async register(body: RegisterBusinessRequest): Promise<AuthResponse> {
    const res = await apiClient.request<AuthResponse>('/api/v1/auth/register', {
      method: 'POST',
      body,
      auth: false,
      skipRefresh: true,
    });
    return {
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
      user: normalizeUser(res.user),
    };
  },

  async login(body: LoginRequest): Promise<AuthResponse> {
    const res = await apiClient.request<AuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body,
      auth: false,
      skipRefresh: true,
    });
    return {
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
      user: normalizeUser(res.user),
    };
  },

  refresh(refreshToken: string): Promise<RefreshResponse> {
    return apiClient.request<RefreshResponse>('/api/v1/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
      skipRefresh: true,
    });
  },

  async me(): Promise<ApiUser> {
    const res = await apiClient.request<unknown>('/api/v1/auth/me', {
      method: 'GET',
    });
    return normalizeUser(unwrapKey(res, 'user'));
  },

  updateFcmToken(fcmToken: string): Promise<{ ok: boolean }> {
    return apiClient.request<{ ok: boolean }>('/api/v1/auth/fcm-token', {
      method: 'PATCH',
      body: { fcmToken },
    });
  },
};

export const usersApi = {
  async list(role?: UserRole): Promise<ApiUser[]> {
    const query = role ? `?role=${encodeURIComponent(role)}` : '';
    const res = await apiClient.request<unknown>(`/api/v1/users${query}`, { method: 'GET' });
    const list = unwrapKey<unknown[]>(res, 'users');
    return Array.isArray(list) ? list.map(normalizeUser) : [];
  },

  async create(body: CreateUserRequest): Promise<ApiUser> {
    const res = await apiClient.request<unknown>('/api/v1/users', {
      method: 'POST',
      body,
    });
    return normalizeUser(unwrapKey(res, 'user'));
  },
};

export const catalogApi = {
  async listProducts(params?: {
    category?: string;
    search?: string;
    includeInactive?: boolean;
  }): Promise<ApiProduct[]> {
    const sp = new URLSearchParams();
    if (params?.category) sp.set('category', params.category);
    if (params?.search) sp.set('search', params.search);
    if (params?.includeInactive) sp.set('includeInactive', 'true');
    const qs = sp.toString();
    const res = await apiClient.request<unknown>(
      `/api/v1/catalog/products${qs ? `?${qs}` : ''}`,
      { method: 'GET' }
    );
    const list = unwrapKey<unknown[]>(res, 'products');
    return Array.isArray(list) ? list.map(normalizeProduct) : [];
  },

  async createProduct(body: CreateProductRequest): Promise<ApiProduct> {
    const payload: Record<string, unknown> = {
      ...body,
      totalQty: body.totalStock,
      extraDayRate:
        body.extraDayRate !== undefined
          ? Math.min(2, Math.max(0, body.extraDayRate))
          : undefined,
    };
    const res = await apiClient.request<unknown>('/api/v1/catalog/products', {
      method: 'POST',
      body: payload,
    });
    return normalizeProduct(unwrapKey(res, 'product'));
  },

  async updateProduct(id: string, body: UpdateProductRequest): Promise<ApiProduct> {
    const payload: Record<string, unknown> = {
      ...body,
      ...(body.totalStock !== undefined ? { totalQty: body.totalStock } : {}),
    };
    if (payload.sku === null) delete payload.sku;
    if (payload.description === null) delete payload.description;
    if (payload.extraDayRate === null) {
      delete payload.extraDayRate;
    } else if (typeof payload.extraDayRate === 'number') {
      payload.extraDayRate = Math.min(2, Math.max(0, payload.extraDayRate));
    }
    const res = await apiClient.request<unknown>(
      `/api/v1/catalog/products/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: payload,
      }
    );
    return normalizeProduct(unwrapKey(res, 'product'));
  },

  async listPackages(params?: {
    search?: string;
    includeInactive?: boolean;
  }): Promise<ApiPackage[]> {
    const sp = new URLSearchParams();
    if (params?.search) sp.set('search', params.search);
    if (params?.includeInactive) sp.set('includeInactive', 'true');
    const qs = sp.toString();
    const res = await apiClient.request<unknown>(
      `/api/v1/catalog/packages${qs ? `?${qs}` : ''}`,
      { method: 'GET' }
    );
    const list = unwrapKey<unknown[]>(res, 'packages');
    return Array.isArray(list) ? list.map(normalizePackage) : [];
  },

  async getPackageById(id: string): Promise<ApiPackage> {
    const res = await apiClient.request<unknown>(
      `/api/v1/catalog/packages/${encodeURIComponent(id)}`,
      { method: 'GET' }
    );
    return normalizePackage(unwrapKey(res, 'package'));
  },

  async createPackage(body: CreatePackageRequest): Promise<ApiPackage> {
    const res = await apiClient.request<unknown>('/api/v1/catalog/packages', {
      method: 'POST',
      body,
    });
    return normalizePackage(unwrapKey(res, 'package'));
  },

  async updatePackage(id: string, body: UpdatePackageRequest): Promise<ApiPackage> {
    const res = await apiClient.request<unknown>(
      `/api/v1/catalog/packages/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body,
      }
    );
    return normalizePackage(unwrapKey(res, 'package'));
  },

  async listShippingZones(): Promise<ApiShippingZone[]> {
    const res = await apiClient.request<unknown>('/api/v1/catalog/shipping-zones', {
      method: 'GET',
    });
    const list = unwrapKey<ApiShippingZone[]>(res, 'zones');
    return Array.isArray(list) ? list : [];
  },

  async createShippingZone(body: CreateShippingZoneRequest): Promise<ApiShippingZone> {
    const res = await apiClient.request<unknown>('/api/v1/catalog/shipping-zones', {
      method: 'POST',
      body,
    });
    return unwrapKey<ApiShippingZone>(res, 'zone');
  },

  async listVehicles(): Promise<ApiVehicle[]> {
    const res = await apiClient.request<unknown>('/api/v1/catalog/vehicles', {
      method: 'GET',
    });
    const list = unwrapKey<ApiVehicle[]>(res, 'vehicles');
    return Array.isArray(list) ? list : [];
  },

  async createVehicle(body: CreateVehicleRequest): Promise<ApiVehicle> {
    const res = await apiClient.request<unknown>('/api/v1/catalog/vehicles', {
      method: 'POST',
      body,
    });
    return unwrapKey<ApiVehicle>(res, 'vehicle');
  },
};

export const inventoryApi = {
  async adjust(body: InventoryAdjustRequest): Promise<InventoryAdjustResponse> {
    const res = await apiClient.request<AnyRecord>('/api/v1/inventory/adjust', {
      method: 'POST',
      body,
    });
    return {
      product: normalizeProduct(res.product),
      log: normalizeInventoryLog(res.log),
    };
  },
};

export const ordersApi = {
  async list(
    statusOrOptions?: OrderStatus | { status?: OrderStatus; assignedToMe?: boolean }
  ): Promise<ApiOrder[]> {
    const sp = new URLSearchParams();
    if (typeof statusOrOptions === 'string') {
      sp.set('status', statusOrOptions);
    } else if (statusOrOptions) {
      if (statusOrOptions.status) sp.set('status', statusOrOptions.status);
      if (statusOrOptions.assignedToMe) sp.set('assignedToMe', 'true');
    }
    const qs = sp.toString();
    const res = await apiClient.request<unknown>(`/api/v1/orders${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
    const list = unwrapKey<unknown[]>(res, 'orders');
    return Array.isArray(list) ? list.map(normalizeOrder) : [];
  },

  async getById(id: string): Promise<ApiOrder> {
    const res = await apiClient.request<unknown>(`/api/v1/orders/${encodeURIComponent(id)}`, {
      method: 'GET',
    });
    return normalizeOrder(unwrapKey(res, 'order'));
  },

  async quote(body: QuoteRequest): Promise<QuoteResponse> {
    const res = await apiClient.request<unknown>('/api/v1/orders/quote', {
      method: 'POST',
      body,
    });
    return normalizeQuote(unwrapKey(res, 'quote'));
  },

  async preReserve(body: PreReserveRequest): Promise<ApiOrder> {
    const res = await apiClient.request<unknown>('/api/v1/orders/pre-reserve', {
      method: 'POST',
      body,
    });
    return hydrateOrderIfNeeded(res);
  },

  async confirm(id: string): Promise<ApiOrder> {
    const res = await apiClient.request<unknown>(
      `/api/v1/orders/${encodeURIComponent(id)}/confirm`,
      {
        method: 'POST',
        body: {},
      }
    );
    return hydrateOrderIfNeeded(res);
  },

  async assign(id: string, body: AssignOrderRequest): Promise<ApiOrder> {
    const res = await apiClient.request<unknown>(
      `/api/v1/orders/${encodeURIComponent(id)}/assign`,
      {
        method: 'POST',
        body,
      }
    );
    return hydrateOrderIfNeeded(res);
  },

  async updateStatus(id: string, body: UpdateOrderStatusRequest): Promise<ApiOrder> {
    const res = await apiClient.request<unknown>(
      `/api/v1/orders/${encodeURIComponent(id)}/status`,
      {
        method: 'POST',
        body,
      }
    );
    return hydrateOrderIfNeeded(res);
  },

  async close(id: string, body: CloseOrderRequest): Promise<ApiOrder> {
    const res = await apiClient.request<unknown>(
      `/api/v1/orders/${encodeURIComponent(id)}/close`,
      {
        method: 'POST',
        body,
      }
    );
    return hydrateOrderIfNeeded(res);
  },

  async addEvidence(id: string, body: CreateEvidenceRequest): Promise<ApiOrderEvidence> {
    const damageNotes =
      typeof body.metadata?.notes === 'string' ? body.metadata.notes : undefined;
    const payload = {
      fulfillmentId: body.fulfillmentId,
      type: body.evidenceType,
      evidenceType: body.evidenceType,
      fileKey: body.fileKey,
      damageNotes,
      clientMutationId: body.clientMutationId,
      capturedAt: body.capturedAt,
      metadata: body.metadata,
    };
    const res = await apiClient.request<unknown>(
      `/api/v1/orders/${encodeURIComponent(id)}/evidences`,
      {
        method: 'POST',
        body: payload,
      }
    );
    return normalizeEvidence(unwrapKey(res, 'evidence'), id);
  },

  async updateLocation(id: string, body: UpdateOrderLocationRequest): Promise<ApiOrder> {
    const res = await apiClient.request<unknown>(
      `/api/v1/orders/${encodeURIComponent(id)}/location`,
      {
        method: 'PATCH',
        body,
      }
    );
    return hydrateOrderIfNeeded(res);
  },

  sendConfirmation(id: string): Promise<SendOrderConfirmationResponse> {
    return apiClient.request<SendOrderConfirmationResponse>(
      `/api/v1/orders/${encodeURIComponent(id)}/send-confirmation`,
      {
        method: 'POST',
        body: {},
      }
    );
  },
};

export const customersApi = {
  async anonymize(id: string): Promise<ApiCustomer> {
    const res = await apiClient.request<unknown>(
      `/api/v1/customers/${encodeURIComponent(id)}/anonymize`,
      {
        method: 'POST',
        body: {},
      }
    );
    return normalizeCustomer(unwrapKey(res, 'customer'));
  },
};

export const tenantApi = {
  async getSettings(): Promise<TenantSettings> {
    const res = await apiClient.request<unknown>('/api/v1/tenant/settings', {
      method: 'GET',
    });
    return unwrapKey<TenantSettings>(res, 'settings');
  },

  async updateSettings(body: UpdateTenantSettingsRequest): Promise<TenantSettings> {
    const res = await apiClient.request<unknown>('/api/v1/tenant/settings', {
      method: 'PATCH',
      body,
    });
    return unwrapKey<TenantSettings>(res, 'settings');
  },
};

export const storageApi = {
  getUploadUrl(mimeType: SupportedImageMimeType): Promise<UploadUrlResponse> {
    return apiClient.request<UploadUrlResponse>('/api/v1/storage/upload-url', {
      method: 'POST',
      body: { mimeType },
    });
  },

  getDownloadUrl(fileKey: string): Promise<DownloadUrlResponse> {
    return apiClient.request<DownloadUrlResponse>(
      `/api/v1/storage/download-url?fileKey=${encodeURIComponent(fileKey)}`,
      { method: 'GET' }
    );
  },
};
