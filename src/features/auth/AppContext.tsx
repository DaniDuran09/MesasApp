import NetInfo from '@react-native-community/netinfo';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { apiClient, type EffectiveBackendMode } from '../../services/apiClient';
import {
  authApi,
  catalogApi,
  customersApi,
  healthApi,
  inventoryApi,
  ordersApi,
  storageApi,
  tenantApi,
  usersApi,
} from '../../services/endpoints';
import {
  type LocalChecklistOverrides,
  type OrderDemoOverlay,
  type UIFulfillment,
  type UIOrder,
  type UIOutboxMutation,
  type UIPackage,
  type UIProduct,
  type UIShippingZone,
  type UIUser,
  type UIVehicle,
  type VehicleStatus,
  buildAlertsFromOrders,
  mapApiOrder,
  mapApiPackage,
  mapApiProduct,
  mapApiShippingZone,
  mapApiUser,
  mapApiVehicle,
  mapFulfillmentsFromOrders,
  mapInventoryLogs,
  mapPersistedOutboxItem,
} from '../../services/mappers';
import { createMutationUuid, processOutboxQueue } from '../../services/outboxSync';
import { outboxStore } from '../../storage/outboxStore';
import type { PersistedOutboxItem } from '../../storage/outboxTypes';
import { type ApiConnectionMode, tokenStore } from '../../storage/tokenStore';
import type {
  AlertItem,
  DamageReportItem,
  EvidenceType,
  InventoryLog,
} from '../../types';
import {
  ApiClientError,
  type ApiInventoryLog,
  type ApiOrder,
  type ApiPackage,
  type ApiProduct,
  type ApiShippingZone,
  type ApiUser,
  type ApiVehicle,
  type CloseOrderDamageInput,
  type CreatePackageRequest,
  type CreateProductRequest,
  type CreateShippingZoneRequest,
  type CreateUserRequest,
  type CreateVehicleRequest,
  type HealthResponse,
  type InventoryAdjustRequest,
  type OrderStatus,
  type PreReserveRequest,
  type QuoteRequest,
  type QuoteResponse,
  type RegisterBusinessRequest,
  type SendOrderConfirmationResponse,
  type SupportedImageMimeType,
  type TenantSettings,
  type UpdateOrderLocationRequest,
  type UpdatePackageRequest,
  type UpdateProductRequest,
  type UpdateTenantSettingsRequest,
  canTransitionOrderStatus,
} from '../../types/api';

const INITIAL_DEMO_OVERLAYS: Record<string, OrderDemoOverlay> = {};

export interface PhotoEvidenceOptions {
  label: string;
  notes?: string;
  localPhotoUri?: string;
  mimeType?: SupportedImageMimeType;
  productId?: string;
  itemName?: string;
  quantityAffected?: number;
  damageType?: 'broken' | 'lost';
}

interface AppContextValue {
  isHydrating: boolean;
  isLoadingData: boolean;
  currentUser: UIUser | null;
  apiMode: EffectiveBackendMode;
  apiBaseUrl: string;
  modePreference: ApiConnectionMode;
  backendHealth: HealthResponse | null;
  authNotice: string | null;
  clearAuthNotice: () => void;
  configureBackend: (url: string | null, mode: ApiConnectionMode) => Promise<HealthResponse | null>;
  checkBackendHealth: () => Promise<HealthResponse | null>;
  loginWithPhone: (phone: string, password: string) => Promise<void>;
  registerBusiness: (input: RegisterBusinessRequest) => Promise<void>;
  createEmployee: (input: CreateUserRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshAllData: () => Promise<void>;
  users: UIUser[];
  products: UIProduct[];
  packages: UIPackage[];
  shippingZones: UIShippingZone[];
  vehicles: UIVehicle[];
  orders: UIOrder[];
  fulfillments: UIFulfillment[];
  alerts: AlertItem[];
  inventoryLogs: InventoryLog[];
  tenantSettings: TenantSettings | null;
  outbox: UIOutboxMutation[];
  isOnline: boolean;
  networkConnected: boolean;
  isSyncing: boolean;
  syncOutboxNow: () => Promise<void>;
  retryOutboxItem: (clientMutationId: string) => Promise<void>;
  removeOutboxItem: (clientMutationId: string) => Promise<void>;
  clearSyncedOutbox: () => Promise<void>;
  // Admin & Backend Flows
  quoteOrder: (input: QuoteRequest) => Promise<QuoteResponse>;
  preReserveOrder: (input: PreReserveRequest) => Promise<UIOrder>;
  refreshOrderById: (orderId: string) => Promise<UIOrder | null>;
  confirmPreReservation: (orderId: string) => Promise<void>;
  cancelOrder: (orderId: string) => Promise<void>;
  resolveModification: (orderId: string, approved: boolean) => void;
  assignOrderLogistics: (
    orderId: string,
    employeeId: string,
    vehicleId: string,
    scheduledAt?: string
  ) => Promise<void>;
  closeOrder: (
    orderId: string,
    damages?: CloseOrderDamageInput[],
    notes?: string
  ) => Promise<void>;
  updateOrderLocation: (
    orderId: string,
    patch: UpdateOrderLocationRequest
  ) => Promise<UIOrder>;
  sendOrderConfirmation: (orderId: string) => Promise<SendOrderConfirmationResponse>;
  anonymizeCustomer: (customerId: string) => Promise<void>;
  getEvidenceDownloadUrl: (fileKey: string) => Promise<string>;
  resolveEscalation: (orderId: string) => void;
  markAlertRead: (alertId: string) => void;
  refreshProducts: (filters?: {
    category?: string;
    search?: string;
    includeInactive?: boolean;
  }) => Promise<void>;
  addProduct: (input: Omit<UIProduct, 'id'> & Partial<CreateProductRequest>) => Promise<void>;
  createCatalogProduct: (input: CreateProductRequest) => Promise<void>;
  updateCatalogProduct: (id: string, patch: UpdateProductRequest) => Promise<void>;
  refreshPackages: (filters?: {
    search?: string;
    includeInactive?: boolean;
  }) => Promise<void>;
  createCatalogPackage: (input: CreatePackageRequest) => Promise<void>;
  updateCatalogPackage: (id: string, patch: UpdatePackageRequest) => Promise<void>;
  adjustInventory: (input: InventoryAdjustRequest) => Promise<void>;
  adjustProductStock: (
    productId: string,
    field: 'totalQty' | 'damagedQty' | 'missingQty',
    delta: number
  ) => Promise<void>;
  createShippingZone: (input: CreateShippingZoneRequest) => Promise<void>;
  createVehicle: (input: CreateVehicleRequest) => Promise<void>;
  toggleVehicleStatus: (vehicleId: string) => void;
  updateTenantSettings: (patch: UpdateTenantSettingsRequest) => Promise<TenantSettings>;
  // Employee Field Flows
  toggleChecklistItem: (
    fulfillmentId: string,
    phase: 'loading' | 'delivery' | 'pickup',
    itemId: string
  ) => void;
  updateChecklistQty: (
    fulfillmentId: string,
    phase: 'loading' | 'delivery' | 'pickup',
    itemId: string,
    qty: number
  ) => void;
  startLoading: (fulfillmentId: string) => Promise<void>;
  startRoute: (fulfillmentId: string) => Promise<void>;
  startPickup: (fulfillmentId: string) => Promise<void>;
  addPhotoEvidence: (
    fulfillmentId: string,
    type: EvidenceType,
    options: PhotoEvidenceOptions
  ) => Promise<void>;
  addSimulatedEvidence: (
    fulfillmentId: string,
    type: EvidenceType,
    label: string,
    notes?: string
  ) => Promise<void>;
  captureSignature: (fulfillmentId: string, signedBy: string) => void;
  finishDelivery: (fulfillmentId: string) => Promise<void>;
  addDamageReport: (
    fulfillmentId: string,
    report: Omit<DamageReportItem, 'id'> & {
      localPhotoUri?: string;
      mimeType?: SupportedImageMimeType;
    }
  ) => Promise<void>;
  removeDamageReport: (fulfillmentId: string, reportId: string) => void;
  finishPickupReport: (fulfillmentId: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isHydrating, setIsHydrating] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [currentApiUser, setCurrentApiUser] = useState<ApiUser | null>(null);
  const [apiMode, setApiMode] = useState<EffectiveBackendMode>('mock');
  const [apiBaseUrl, setApiBaseUrl] = useState('');
  const [modePreference, setModePreference] = useState<ApiConnectionMode>('auto');
  const [backendHealth, setBackendHealth] = useState<HealthResponse | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [apiUsers, setApiUsers] = useState<ApiUser[]>([]);
  const [apiProducts, setApiProducts] = useState<ApiProduct[]>([]);
  const [apiPackages, setApiPackages] = useState<ApiPackage[]>([]);
  const [apiZones, setApiZones] = useState<ApiShippingZone[]>([]);
  const [apiVehicles, setApiVehicles] = useState<ApiVehicle[]>([]);
  const [apiOrders, setApiOrders] = useState<ApiOrder[]>([]);
  const [rawLogs, setRawLogs] = useState<ApiInventoryLog[]>([]);
  const [tenantSettings, setTenantSettings] = useState<TenantSettings | null>(null);

  const [persistedOutbox, setPersistedOutbox] = useState<PersistedOutboxItem[]>([]);
  const [vehicleStatusOverrides, setVehicleStatusOverrides] = useState<
    Record<string, VehicleStatus>
  >({});
  const [checklistOverrides, setChecklistOverrides] = useState<
    Record<string, LocalChecklistOverrides>
  >({});
  const [damageDraftsByOrder, setDamageDraftsByOrder] = useState<
    Record<string, DamageReportItem[]>
  >({});
  const [overlaysByFolio, setOverlaysByFolio] =
    useState<Record<string, OrderDemoOverlay>>(INITIAL_DEMO_OVERLAYS);
  const [readAlertIds, setReadAlertIds] = useState<Set<string>>(() => new Set());

  const [networkConnected, setNetworkConnected] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncLockRef = useRef(false);

  const isOnline = networkConnected;

  const syncMetadata = useCallback(() => {
    setApiMode(apiClient.getEffectiveMode());
    setApiBaseUrl(apiClient.getConfiguredUrl());
    setModePreference(apiClient.getModePreference());
  }, []);

  const checkBackendHealth = useCallback(async (): Promise<HealthResponse | null> => {
    await apiClient.init();
    syncMetadata();
    try {
      const health = await healthApi.check();
      setBackendHealth(health);
      return health;
    } catch {
      setBackendHealth(null);
      return null;
    }
  }, [syncMetadata]);

  const loadOutboxForTenant = useCallback(async (tenantId?: string) => {
    const rows = await outboxStore.getAll(tenantId);
    setPersistedOutbox(rows);
    return rows;
  }, []);

  const refreshAllData = useCallback(
    async (userOverride?: ApiUser | null) => {
      const activeUser = userOverride ?? currentApiUser;
      if (!activeUser) return;

      setIsLoadingData(true);
      try {
        const isAdmin = activeUser.role === 'admin' || activeUser.role === 'superadmin';
        const [productsRes, packagesRes, zonesRes, vehiclesRes, ordersRes, usersRes, settingsRes] =
          await Promise.all([
            catalogApi.listProducts({ includeInactive: isAdmin }),
            catalogApi.listPackages({ includeInactive: isAdmin }).catch(() => []),
            catalogApi.listShippingZones(),
            catalogApi.listVehicles(),
            ordersApi.list(),
            isAdmin ? usersApi.list().catch(() => [activeUser]) : Promise.resolve([activeUser]),
            isAdmin ? tenantApi.getSettings().catch(() => null) : Promise.resolve(null),
          ]);

        setApiProducts(productsRes);
        setApiPackages(packagesRes);
        setApiZones(zonesRes);
        setApiVehicles(vehiclesRes);
        setApiOrders(ordersRes);
        setApiUsers(usersRes);
        setTenantSettings(
          settingsRes ??
            (activeUser.tenant
              ? {
                  defaultShippingFee: activeUser.tenant.defaultShippingFee ?? '0.00',
                  defaultManeuverFee: activeUser.tenant.defaultManeuverFee ?? '0.00',
                  defaultNightDeliveryFee: activeUser.tenant.defaultNightDeliveryFee ?? '0.00',
                  preReserveHours: 2,
                  currency: 'MXN',
                  originAddress: null,
                }
              : null)
        );

        if (apiClient.getEffectiveMode() === 'mock') {
          const mockLogs = await apiClient.getMockInventoryLogs();
          setRawLogs((prev) => (mockLogs.length > 0 ? mockLogs : prev));
        }
        await loadOutboxForTenant(activeUser.tenantId);
      } finally {
        setIsLoadingData(false);
      }
    },
    [currentApiUser, loadOutboxForTenant]
  );

  // Auth failure handler preserves driver Outbox in SQLite!
  useEffect(() => {
    apiClient.setAuthFailureListener(() => {
      setCurrentApiUser(null);
      setAuthNotice(
        'Tu sesión expiró. Inicia sesión nuevamente para sincronizar tus registros guardados.'
      );
    });
    return () => {
      apiClient.setAuthFailureListener(null);
    };
  }, []);

  // Real NetInfo connectivity subscription
  useEffect(() => {
    NetInfo.fetch()
      .then((state) => {
        setNetworkConnected(state.isConnected !== false);
      })
      .catch(() => {
        setNetworkConnected(true);
      });

    const unsubscribe = NetInfo.addEventListener((state) => {
      setNetworkConnected(state.isConnected !== false);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // App startup session + SQLite outbox hydration
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await apiClient.init();
        if (!active) return;
        syncMetadata();

        try {
          const health = await healthApi.check();
          if (active) setBackendHealth(health);
        } catch {
          if (active) setBackendHealth(null);
        }

        const [{ accessToken, refreshToken }, cachedUser] = await Promise.all([
          tokenStore.getTokens(),
          outboxStore.getCachedUser(),
        ]);

        if (accessToken || refreshToken) {
          try {
            const me = await authApi.me();
            if (!active) return;
            await outboxStore.setCachedUser(me);
            setCurrentApiUser(me);
            await refreshAllData(me);
          } catch (err) {
            if (!active) return;
            if (err instanceof ApiClientError && err.status === 0 && cachedUser) {
              // Offline startup with valid persisted tokens -> restore cached user & outbox
              setCurrentApiUser(cachedUser);
              await loadOutboxForTenant(cachedUser.tenantId);
            } else if (!(err instanceof ApiClientError && err.status === 401)) {
              setCurrentApiUser(null);
            }
          }
        }
      } finally {
        if (active) setIsHydrating(false);
      }
    })();

    return () => {
      active = false;
    };
    // Run only once at mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncOutboxNow = useCallback(async () => {
    if (!currentApiUser || !isOnline || syncLockRef.current) return;
    const pending = await outboxStore.getPending(currentApiUser.tenantId);
    if (pending.length === 0) {
      await loadOutboxForTenant(currentApiUser.tenantId);
      return;
    }

    syncLockRef.current = true;
    setIsSyncing(true);
    try {
      const result = await processOutboxQueue(currentApiUser.tenantId, isOnline);
      setPersistedOutbox(result.items);
      if (result.authAborted) {
        setAuthNotice(
          'Sesión requerida para completar la sincronización; tu cola local sigue intacta.'
        );
      } else if (result.syncedCount > 0) {
        await refreshAllData(currentApiUser);
      }
    } finally {
      syncLockRef.current = false;
      setIsSyncing(false);
    }
  }, [currentApiUser, isOnline, loadOutboxForTenant, refreshAllData]);

  // Automatic FIFO flush when connection comes back
  useEffect(() => {
    if (isOnline && currentApiUser) {
      const hasQueued = persistedOutbox.some((item) => item.status === 'queued');
      if (hasQueued && !syncLockRef.current) {
        void syncOutboxNow();
      }
    }
  }, [isOnline, currentApiUser, persistedOutbox, syncOutboxNow]);

  const configureBackend = useCallback(
    async (url: string | null, mode: ApiConnectionMode): Promise<HealthResponse | null> => {
      await apiClient.setConnectionConfig(url, mode);
      syncMetadata();
      return checkBackendHealth();
    },
    [checkBackendHealth, syncMetadata]
  );

  const loginWithPhone = useCallback(
    async (phone: string, password: string) => {
      setAuthNotice(null);
      const res = await authApi.login({
        phone: phone.trim(),
        password,
      });
      await tokenStore.setTokens(res.accessToken, res.refreshToken);
      await outboxStore.setCachedUser(res.user);
      setCurrentApiUser(res.user);
      await refreshAllData(res.user);
    },
    [refreshAllData]
  );

  const registerBusiness = useCallback(
    async (input: RegisterBusinessRequest) => {
      setAuthNotice(null);
      const res = await authApi.register(input);
      await tokenStore.setTokens(res.accessToken, res.refreshToken);
      await outboxStore.setCachedUser(res.user);
      setCurrentApiUser(res.user);
      await refreshAllData(res.user);
    },
    [refreshAllData]
  );

  const createEmployee = useCallback(async (input: CreateUserRequest) => {
    const created = await usersApi.create(input);
    setApiUsers((prev) => [...prev, created]);
  }, []);

  const logout = useCallback(async () => {
    await tokenStore.clearTokens();
    await outboxStore.setCachedUser(null);
    setCurrentApiUser(null);
    setApiOrders([]);
    setApiProducts([]);
    setApiPackages([]);
    setApiZones([]);
    setApiVehicles([]);
    setApiUsers([]);
    setTenantSettings(null);
    setAuthNotice(null);
  }, []);

  const retryOutboxItem = useCallback(
    async (clientMutationId: string) => {
      if (!currentApiUser) return;
      await outboxStore.updateItem(clientMutationId, {
        status: 'queued',
        errorMessage: undefined,
      });
      await loadOutboxForTenant(currentApiUser.tenantId);
      if (isOnline) {
        await syncOutboxNow();
      }
    },
    [currentApiUser, isOnline, loadOutboxForTenant, syncOutboxNow]
  );

  const removeOutboxItem = useCallback(
    async (clientMutationId: string) => {
      if (!currentApiUser) return;
      await outboxStore.removeItem(clientMutationId);
      await loadOutboxForTenant(currentApiUser.tenantId);
    },
    [currentApiUser, loadOutboxForTenant]
  );

  const clearSyncedOutbox = useCallback(async () => {
    if (!currentApiUser) return;
    await outboxStore.clearSynced(currentApiUser.tenantId);
    await loadOutboxForTenant(currentApiUser.tenantId);
  }, [currentApiUser, loadOutboxForTenant]);

  // Derived mapped collections for UI
  const currentUser = useMemo<UIUser | null>(
    () => (currentApiUser ? mapApiUser(currentApiUser) : null),
    [currentApiUser]
  );

  const users = useMemo(() => apiUsers.map(mapApiUser), [apiUsers]);
  const products = useMemo(() => apiProducts.map(mapApiProduct), [apiProducts]);
  const packages = useMemo(() => apiPackages.map(mapApiPackage), [apiPackages]);
  const shippingZones = useMemo(() => apiZones.map(mapApiShippingZone), [apiZones]);
  const vehicles = useMemo(
    () => apiVehicles.map((v) => mapApiVehicle(v, apiOrders, vehicleStatusOverrides)),
    [apiVehicles, apiOrders, vehicleStatusOverrides]
  );
  const orders = useMemo(
    () =>
      apiOrders.map((o) =>
        mapApiOrder(o, apiZones, damageDraftsByOrder, overlaysByFolio)
      ),
    [apiOrders, apiZones, damageDraftsByOrder, overlaysByFolio]
  );
  const fulfillments = useMemo(
    () =>
      mapFulfillmentsFromOrders(
        orders,
        apiOrders,
        currentUser,
        checklistOverrides,
        persistedOutbox
      ),
    [orders, apiOrders, currentUser, checklistOverrides, persistedOutbox]
  );
  const outbox = useMemo(
    () => persistedOutbox.map(mapPersistedOutboxItem),
    [persistedOutbox]
  );
  const inventoryLogs = useMemo(
    () => mapInventoryLogs(rawLogs, products, users),
    [rawLogs, products, users]
  );
  const alerts = useMemo(
    () => buildAlertsFromOrders(orders, readAlertIds),
    [orders, readAlertIds]
  );

  const mergeApiOrder = useCallback((updated: ApiOrder) => {
    setApiOrders((prev) => {
      const idx = prev.findIndex((o) => o.id === updated.id);
      if (idx < 0) return [updated, ...prev];
      const next = [...prev];
      next[idx] = updated;
      return next;
    });
  }, []);

  // Admin & Backend order flows
  const quoteOrder = useCallback((input: QuoteRequest) => {
    return ordersApi.quote(input);
  }, []);

  const preReserveOrder = useCallback(
    async (input: PreReserveRequest): Promise<UIOrder> => {
      const created = await ordersApi.preReserve(input);
      mergeApiOrder(created);
      return mapApiOrder(created, apiZones, damageDraftsByOrder, overlaysByFolio);
    },
    [apiZones, damageDraftsByOrder, mergeApiOrder, overlaysByFolio]
  );

  const refreshOrderById = useCallback(
    async (orderId: string): Promise<UIOrder | null> => {
      const fresh = await ordersApi.getById(orderId);
      mergeApiOrder(fresh);
      return mapApiOrder(fresh, apiZones, damageDraftsByOrder, overlaysByFolio);
    },
    [apiZones, damageDraftsByOrder, mergeApiOrder, overlaysByFolio]
  );

  const confirmPreReservation = useCallback(
    async (orderId: string) => {
      const updated = await ordersApi.confirm(orderId);
      mergeApiOrder(updated);
    },
    [mergeApiOrder]
  );

  const cancelOrder = useCallback(
    async (orderId: string) => {
      const updated = await ordersApi.updateStatus(orderId, { status: 'cancelled' });
      mergeApiOrder(updated);
    },
    [mergeApiOrder]
  );

  const resolveModification = useCallback(
    (orderId: string, approved: boolean) => {
      const target = apiOrders.find((o) => o.id === orderId);
      if (!target) return;
      const overlay = overlaysByFolio[target.folio];
      if (!overlay?.modificationRequest) return;

      const mod = overlay.modificationRequest;
      setOverlaysByFolio((prev) => ({
        ...prev,
        [target.folio]: {
          ...prev[target.folio],
          modificationRequest: {
            ...mod,
            status: approved ? 'approved' : 'rejected',
          },
        },
      }));

      if (approved) {
        setApiOrders((prev) =>
          prev.map((o) => {
            if (o.id !== orderId) return o;
            const prevTotal = Number(o.totalAmount);
            const prevBalance = Number(o.balanceDue);
            const delta = mod.proposedTotal - prevTotal;
            return {
              ...o,
              totalAmount: mod.proposedTotal.toFixed(2),
              balanceDue: Math.max(0, prevBalance + delta).toFixed(2),
              items: mod.proposedItems.map((pi) => ({
                id: pi.id,
                orderId: o.id,
                productId: pi.productId,
                quantity: pi.quantity,
                unitPrice: pi.unitPrice.toFixed(2),
                product: apiProducts.find((p) => p.id === pi.productId) ?? null,
              })),
            };
          })
        );
      }
    },
    [apiOrders, apiProducts, overlaysByFolio]
  );

  const assignOrderLogistics = useCallback(
    async (
      orderId: string,
      employeeId: string,
      vehicleId: string,
      scheduledAt?: string
    ) => {
      const target = apiOrders.find((o) => o.id === orderId);
      const fallbackSchedule = target?.eventStart ?? new Date(Date.now() + 3600_000).toISOString();
      const updated = await ordersApi.assign(orderId, {
        employeeId,
        vehicleId,
        scheduledAt: scheduledAt ?? fallbackSchedule,
      });
      mergeApiOrder(updated);
    },
    [apiOrders, mergeApiOrder]
  );

  const closeOrder = useCallback(
    async (orderId: string, damages?: CloseOrderDamageInput[], notes?: string) => {
      const targetUi = orders.find((o) => o.id === orderId);
      const payloadDamages: CloseOrderDamageInput[] =
        damages ??
        (targetUi?.damageReports ?? []).map((dr) => ({
          productId: dr.productId,
          type: dr.kind === 'damaged' ? 'broken' : 'lost',
          quantity: dr.quantity,
          notes: dr.notes,
        }));

      const updated = await ordersApi.close(orderId, {
        damages: payloadDamages,
        notes,
      });
      mergeApiOrder(updated);
      setDamageDraftsByOrder((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
      await refreshAllData();
    },
    [mergeApiOrder, orders, refreshAllData]
  );

  const updateOrderLocation = useCallback(
    async (orderId: string, patch: UpdateOrderLocationRequest): Promise<UIOrder> => {
      const updated = await ordersApi.updateLocation(orderId, patch);
      mergeApiOrder(updated);
      return mapApiOrder(updated, apiZones, damageDraftsByOrder, overlaysByFolio);
    },
    [apiZones, damageDraftsByOrder, mergeApiOrder, overlaysByFolio]
  );

  const sendOrderConfirmation = useCallback(
    async (orderId: string): Promise<SendOrderConfirmationResponse> => {
      return ordersApi.sendConfirmation(orderId);
    },
    []
  );

  const anonymizeCustomer = useCallback(
    async (customerId: string) => {
      const updatedCustomer = await customersApi.anonymize(customerId);
      setApiOrders((prev) =>
        prev.map((o) => (o.customerId === customerId ? { ...o, customer: updatedCustomer } : o))
      );
    },
    []
  );

  const getEvidenceDownloadUrl = useCallback(async (fileKey: string) => {
    const res = await storageApi.getDownloadUrl(fileKey);
    return res.downloadUrl;
  }, []);

  const resolveEscalation = useCallback(
    (orderId: string) => {
      const target = apiOrders.find((o) => o.id === orderId);
      if (!target) return;
      setOverlaysByFolio((prev) => ({
        ...prev,
        [target.folio]: {
          ...prev[target.folio],
          escalated: false,
        },
      }));
    },
    [apiOrders]
  );

  const markAlertRead = useCallback((alertId: string) => {
    setReadAlertIds((prev) => {
      const next = new Set(prev);
      next.add(alertId);
      return next;
    });
  }, []);

  // Catalog, Inventory & Logistics
  const refreshProducts = useCallback(
    async (filters?: {
      category?: string;
      search?: string;
      includeInactive?: boolean;
    }) => {
      const res = await catalogApi.listProducts(filters);
      setApiProducts(res);
    },
    []
  );

  const createCatalogProduct = useCallback(async (input: CreateProductRequest) => {
    const created = await catalogApi.createProduct(input);
    setApiProducts((prev) => [created, ...prev]);
  }, []);

  const addProduct = useCallback(
    async (input: Omit<UIProduct, 'id'> & Partial<CreateProductRequest>) => {
      await createCatalogProduct({
        name: input.name,
        category: input.category,
        sku: input.sku ?? input.model,
        description: input.description ?? undefined,
        totalStock: input.totalQty,
        dailyPrice: input.dailyPrice,
        extraDayRate: input.extraDayRate,
        bufferHours: input.bufferHours,
        active: input.active ?? true,
      });
    },
    [createCatalogProduct]
  );

  const updateCatalogProduct = useCallback(async (id: string, patch: UpdateProductRequest) => {
    const updated = await catalogApi.updateProduct(id, patch);
    setApiProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
  }, []);

  const refreshPackages = useCallback(
    async (filters?: { search?: string; includeInactive?: boolean }) => {
      const res = await catalogApi.listPackages(filters);
      setApiPackages(res);
    },
    []
  );

  const createCatalogPackage = useCallback(async (input: CreatePackageRequest) => {
    const created = await catalogApi.createPackage(input);
    setApiPackages((prev) => [created, ...prev]);
  }, []);

  const updateCatalogPackage = useCallback(async (id: string, patch: UpdatePackageRequest) => {
    const updated = await catalogApi.updatePackage(id, patch);
    setApiPackages((prev) => prev.map((pkg) => (pkg.id === id ? updated : pkg)));
  }, []);

  const adjustInventory = useCallback(async (input: InventoryAdjustRequest) => {
    const res = await inventoryApi.adjust(input);
    setApiProducts((prev) => prev.map((p) => (p.id === res.product.id ? res.product : p)));
    setRawLogs((prev) => [res.log, ...prev]);
  }, []);

  const adjustProductStock = useCallback(
    async (
      productId: string,
      field: 'totalQty' | 'damagedQty' | 'missingQty',
      delta: number
    ) => {
      if (delta === 0) return;
      const absQty = Math.abs(delta);
      const type: InventoryAdjustRequest['type'] =
        field === 'damagedQty'
          ? delta > 0
            ? 'broken'
            : 'repaired'
          : field === 'missingQty'
            ? 'lost'
            : 'restocked';
      await adjustInventory({
        productId,
        type,
        quantity: absQty,
        notes: 'Ajuste rápido desde inventario',
      });
    },
    [adjustInventory]
  );

  const createShippingZone = useCallback(async (input: CreateShippingZoneRequest) => {
    const created = await catalogApi.createShippingZone(input);
    setApiZones((prev) => [created, ...prev]);
  }, []);

  const createVehicle = useCallback(async (input: CreateVehicleRequest) => {
    const created = await catalogApi.createVehicle(input);
    setApiVehicles((prev) => [created, ...prev]);
  }, []);

  const toggleVehicleStatus = useCallback((vehicleId: string) => {
    const sequence: VehicleStatus[] = ['disponible', 'en_ruta', 'mantenimiento'];
    setVehicleStatusOverrides((prev) => {
      const current = prev[vehicleId] ?? 'disponible';
      const next = sequence[(sequence.indexOf(current) + 1) % sequence.length];
      return { ...prev, [vehicleId]: next };
    });
  }, []);

  const updateTenantSettings = useCallback(
    async (patch: UpdateTenantSettingsRequest): Promise<TenantSettings> => {
      const updated = await tenantApi.updateSettings(patch);
      setTenantSettings(updated);
      return updated;
    },
    []
  );

  // Helper to apply optimistic transition locally & persist FIFO SQLite mutation
  const queueOrderTransition = useCallback(
    async (
      fulfillmentId: string,
      targetStatus: OrderStatus,
      summary: string,
      options?: {
        notes?: string;
        checklistData?: Record<string, unknown>;
        checklistStatus?: 'pending' | 'in_progress' | 'completed';
      }
    ) => {
      const f = fulfillments.find((x) => x.id === fulfillmentId);
      const apiOrder = apiOrders.find((o) => o.id === (f?.orderId ?? ''));
      if (!f || !apiOrder || !currentApiUser) return;

      if (!canTransitionOrderStatus(apiOrder.status, targetStatus)) {
        throw new ApiClientError(
          409,
          'INVALID_TRANSITION',
          `Transición no permitida de "${apiOrder.status}" hacia "${targetStatus}".`
        );
      }

      const clientMutationId = createMutationUuid();

      // Optimistic order & fulfillment patch
      setApiOrders((prev) =>
        prev.map((o) => {
          if (o.id !== apiOrder.id) return o;
          const nextFulfillments =
            targetStatus === 'in_pickup'
              ? [
                  {
                    id: fulfillmentId,
                    orderId: o.id,
                    employeeId: currentApiUser.id,
                    vehicleId: o.fulfillments?.[0]?.vehicleId ?? null,
                    type: 'pickup' as const,
                    scheduledAt: o.eventEnd,
                    startedAt: new Date().toISOString(),
                    checklistStatus: options?.checklistStatus ?? ('in_progress' as const),
                    checklistData: options?.checklistData ?? null,
                    employee: currentApiUser,
                    vehicle: o.fulfillments?.[0]?.vehicle ?? null,
                  },
                  ...(o.fulfillments ?? []).filter((item) => item.id !== fulfillmentId),
                ]
              : (o.fulfillments ?? []).map((item) =>
                  item.id === fulfillmentId
                    ? {
                        ...item,
                        checklistStatus: options?.checklistStatus ?? item.checklistStatus,
                        checklistData: options?.checklistData ?? item.checklistData,
                      }
                    : item
                );

          return {
            ...o,
            status: targetStatus,
            fulfillments: nextFulfillments,
          };
        })
      );

      const mutation: PersistedOutboxItem = {
        clientMutationId,
        tenantId: currentApiUser.tenantId,
        orderId: apiOrder.id,
        orderFolio: apiOrder.folio,
        fulfillmentId,
        kind: 'ORDER_STATUS',
        summary,
        payload: {
          status: targetStatus,
          notes: options?.notes,
          checklistData: options?.checklistData,
          checklistStatus: options?.checklistStatus,
        },
        status: 'queued',
        retryCount: 0,
        createdAt: new Date().toISOString(),
      };

      await outboxStore.enqueue(mutation);
      await loadOutboxForTenant(currentApiUser.tenantId);

      if (isOnline) {
        void syncOutboxNow();
      }
    },
    [apiOrders, currentApiUser, fulfillments, isOnline, loadOutboxForTenant, syncOutboxNow]
  );

  const toggleChecklistItem = useCallback(
    (fulfillmentId: string, phase: 'loading' | 'delivery' | 'pickup', itemId: string) => {
      const route = fulfillments.find((f) => f.id === fulfillmentId);
      if (!route) return;
      const list =
        phase === 'loading'
          ? route.loadingChecklist
          : phase === 'delivery'
            ? route.deliveryChecklist
            : route.pickupChecklist;
      const targetItem = list.find((i) => i.id === itemId);
      if (!targetItem) return;

      const keyMap =
        phase === 'loading'
          ? 'loadingDone'
          : phase === 'delivery'
            ? 'deliveryDone'
            : 'pickupDone';

      setChecklistOverrides((prev) => {
        const cur = prev[fulfillmentId] ?? {};
        const currentPhaseMap = cur[keyMap] ?? {};
        return {
          ...prev,
          [fulfillmentId]: {
            ...cur,
            [keyMap]: {
              ...currentPhaseMap,
              [targetItem.productId]: !targetItem.done,
            },
          },
        };
      });
    },
    [fulfillments]
  );

  const updateChecklistQty = useCallback(
    (
      fulfillmentId: string,
      _phase: 'loading' | 'delivery' | 'pickup',
      itemId: string,
      qty: number
    ) => {
      const route = fulfillments.find((f) => f.id === fulfillmentId);
      const targetItem = route?.pickupChecklist.find((i) => i.id === itemId);
      if (!targetItem) return;

      const clamped = Math.max(0, Math.min(targetItem.expectedQty, qty));

      setChecklistOverrides((prev) => {
        const cur = prev[fulfillmentId] ?? {};
        return {
          ...prev,
          [fulfillmentId]: {
            ...cur,
            pickupQty: {
              ...(cur.pickupQty ?? {}),
              [targetItem.productId]: clamped,
            },
          },
        };
      });
    },
    [fulfillments]
  );

  const startLoading = useCallback(
    async (fulfillmentId: string) => {
      const route = fulfillments.find((f) => f.id === fulfillmentId);
      if (!route) return;
      await queueOrderTransition(
        fulfillmentId,
        'loading',
        `Inicio de carga en bodega · ${route.orderFolio}`,
        { checklistStatus: 'in_progress' }
      );
    },
    [fulfillments, queueOrderTransition]
  );

  const startRoute = useCallback(
    async (fulfillmentId: string) => {
      const route = fulfillments.find((f) => f.id === fulfillmentId);
      if (!route) return;
      const loadedItems = Object.fromEntries(
        route.loadingChecklist.map((item) => [item.productId, item.done])
      );
      await queueOrderTransition(
        fulfillmentId,
        'in_route',
        `Carga completada y salida a ruta · ${route.orderFolio}`,
        {
          checklistStatus: 'completed',
          checklistData: { loadedItems },
        }
      );
    },
    [fulfillments, queueOrderTransition]
  );

  const startPickup = useCallback(
    async (fulfillmentId: string) => {
      const route = fulfillments.find((f) => f.id === fulfillmentId);
      if (!route) return;
      await queueOrderTransition(
        fulfillmentId,
        'in_pickup',
        `Inicio de recolección en sitio · ${route.orderFolio}`,
        { checklistStatus: 'in_progress' }
      );
    },
    [fulfillments, queueOrderTransition]
  );

  const addPhotoEvidence = useCallback(
    async (
      fulfillmentId: string,
      type: EvidenceType,
      options: PhotoEvidenceOptions
    ) => {
      const route = fulfillments.find((f) => f.id === fulfillmentId);
      if (!route || !currentApiUser) return;

      const clientMutationId = createMutationUuid();
      const capturedAt = new Date().toISOString();
      const mimeType: SupportedImageMimeType = options.mimeType ?? 'image/jpeg';

      // Optimistic evidence preview on order
      setApiOrders((prev) =>
        prev.map((o) =>
          o.id === route.orderId
            ? {
                ...o,
                evidences: [
                  {
                    id: `ev-${clientMutationId}`,
                    orderId: o.id,
                    fulfillmentId,
                    fileKey: options.localPhotoUri ? `local://${clientMutationId}` : 'local://sim.jpg',
                    evidenceType: type,
                    uploadedBy: currentApiUser.id,
                    capturedAt,
                    metadata: {
                      label: options.label,
                      notes: options.notes,
                      itemName: options.itemName,
                      quantityAffected: options.quantityAffected,
                      productId: options.productId,
                      damageType: options.damageType,
                    },
                  },
                  ...(o.evidences ?? []),
                ],
              }
            : o
        )
      );

      const mutation: PersistedOutboxItem = {
        clientMutationId,
        tenantId: currentApiUser.tenantId,
        orderId: route.orderId,
        orderFolio: route.orderFolio,
        fulfillmentId,
        kind: 'UPLOAD_EVIDENCE',
        summary: `Evidencia (${type}): ${options.label}`,
        localPhotoUri: options.localPhotoUri,
        payload: {
          fulfillmentId,
          evidenceType: type,
          capturedAt,
          mimeType,
          metadata: {
            label: options.label,
            notes: options.notes,
            itemName: options.itemName,
            quantityAffected: options.quantityAffected,
            productId: options.productId,
            damageType: options.damageType,
          },
        },
        status: 'queued',
        retryCount: 0,
        createdAt: capturedAt,
      };

      await outboxStore.enqueue(mutation);
      await loadOutboxForTenant(currentApiUser.tenantId);

      if (isOnline) {
        void syncOutboxNow();
      }
    },
    [currentApiUser, fulfillments, isOnline, loadOutboxForTenant, syncOutboxNow]
  );

  const addSimulatedEvidence = useCallback(
    async (fulfillmentId: string, type: EvidenceType, label: string, notes?: string) => {
      await addPhotoEvidence(fulfillmentId, type, { label, notes });
    },
    [addPhotoEvidence]
  );

  const captureSignature = useCallback((fulfillmentId: string, signedBy: string) => {
    setChecklistOverrides((prev) => ({
      ...prev,
      [fulfillmentId]: {
        ...(prev[fulfillmentId] ?? {}),
        hasSignature: true,
        signedBy: signedBy.trim() || 'Cliente',
      },
    }));
  }, []);

  const finishDelivery = useCallback(
    async (fulfillmentId: string) => {
      const route = fulfillments.find((f) => f.id === fulfillmentId);
      if (!route) return;
      await queueOrderTransition(
        fulfillmentId,
        'delivered',
        `Entrega finalizada${!isOnline ? ' (en cola offline)' : ''} · ${route.orderFolio}`,
        {
          checklistStatus: 'completed',
          checklistData: {
            signedBy: route.signedBy,
            deliveredItems: Object.fromEntries(
              route.deliveryChecklist.map((i) => [i.productId, i.done])
            ),
          },
        }
      );
    },
    [fulfillments, isOnline, queueOrderTransition]
  );

  const addDamageReport = useCallback(
    async (
      fulfillmentId: string,
      report: Omit<DamageReportItem, 'id'> & {
        localPhotoUri?: string;
        mimeType?: SupportedImageMimeType;
      }
    ) => {
      const route = fulfillments.find((f) => f.id === fulfillmentId);
      if (!route) return;

      const expectedQty =
        route.pickupChecklist.find((i) => i.productId === report.productId)?.expectedQty ??
        report.quantity;
      const safeQty = Math.max(1, Math.min(expectedQty, report.quantity));

      const draft: DamageReportItem = {
        id: `dr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: report.productId,
        productName: report.productName,
        kind: report.kind,
        quantity: safeQty,
        notes: report.notes,
        hasPhoto: report.hasPhoto,
      };

      setDamageDraftsByOrder((prev) => ({
        ...prev,
        [route.orderId]: [draft, ...(prev[route.orderId] ?? [])],
      }));

      // Solo subir evidencia fotográfica cuando el usuario adjuntó una foto real
      if (report.localPhotoUri) {
        await addPhotoEvidence(fulfillmentId, 'damage', {
          label: `Incidencia: ${safeQty} ${report.productName}`,
          notes: report.notes,
          localPhotoUri: report.localPhotoUri,
          mimeType: report.mimeType,
          productId: report.productId,
          itemName: report.productName,
          quantityAffected: safeQty,
          damageType: report.kind === 'damaged' ? 'broken' : 'lost',
        });
      }
    },
    [addPhotoEvidence, fulfillments]
  );

  const removeDamageReport = useCallback(
    (fulfillmentId: string, reportId: string) => {
      const route = fulfillments.find((f) => f.id === fulfillmentId);
      if (!route) return;

      setDamageDraftsByOrder((prev) => {
        const current = prev[route.orderId] ?? [];
        return {
          ...prev,
          [route.orderId]: current.filter((d) => d.id !== reportId),
        };
      });

      if (reportId.startsWith('dr-ev-')) {
        const evId = reportId.slice('dr-ev-'.length);
        setApiOrders((prev) =>
          prev.map((o) =>
            o.id === route.orderId
              ? { ...o, evidences: (o.evidences ?? []).filter((e) => e.id !== evId) }
              : o
          )
        );
      }
    },
    [fulfillments]
  );

  const finishPickupReport = useCallback(
    async (fulfillmentId: string) => {
      const route = fulfillments.find((f) => f.id === fulfillmentId);
      const apiOrder = apiOrders.find((o) => o.id === (route?.orderId ?? ''));
      if (!route || !apiOrder || !currentApiUser) return;

      const pickupMap = Object.fromEntries(
        route.pickupChecklist.map((i) => [i.productId, { checkedQty: i.checkedQty, done: i.done }])
      );

      if (apiOrder.status === 'delivered') {
        await queueOrderTransition(
          fulfillmentId,
          'in_pickup',
          `Reporte de recolección enviado · ${route.orderFolio}`,
          { checklistStatus: 'completed', checklistData: { pickupMap } }
        );
      } else {
        // Already in_pickup: update checklist state locally and flush pending outbox evidences
        setApiOrders((prev) =>
          prev.map((o) =>
            o.id === apiOrder.id
              ? {
                  ...o,
                  fulfillments: (o.fulfillments ?? []).map((item) =>
                    item.id === fulfillmentId
                      ? { ...item, checklistStatus: 'completed', checklistData: { pickupMap } }
                      : item
                  ),
                }
              : o
          )
        );
        if (isOnline) {
          await syncOutboxNow();
        }
      }
    },
    [apiOrders, currentApiUser, fulfillments, isOnline, queueOrderTransition, syncOutboxNow]
  );

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  const value: AppContextValue = {
    isHydrating,
    isLoadingData,
    currentUser,
    apiMode,
    apiBaseUrl,
    modePreference,
    backendHealth,
    authNotice,
    clearAuthNotice,
    configureBackend,
    checkBackendHealth,
    loginWithPhone,
    registerBusiness,
    createEmployee,
    logout,
    refreshAllData,
    users,
    products,
    packages,
    shippingZones,
    vehicles,
    orders,
    fulfillments,
    alerts,
    inventoryLogs,
    tenantSettings,
    outbox,
    isOnline,
    networkConnected,
    isSyncing,
    syncOutboxNow,
    retryOutboxItem,
    removeOutboxItem,
    clearSyncedOutbox,
    quoteOrder,
    preReserveOrder,
    refreshOrderById,
    confirmPreReservation,
    cancelOrder,
    resolveModification,
    assignOrderLogistics,
    closeOrder,
    updateOrderLocation,
    sendOrderConfirmation,
    anonymizeCustomer,
    getEvidenceDownloadUrl,
    resolveEscalation,
    markAlertRead,
    refreshProducts,
    addProduct,
    createCatalogProduct,
    updateCatalogProduct,
    refreshPackages,
    createCatalogPackage,
    updateCatalogPackage,
    adjustInventory,
    adjustProductStock,
    createShippingZone,
    createVehicle,
    toggleVehicleStatus,
    updateTenantSettings,
    toggleChecklistItem,
    updateChecklistQty,
    startLoading,
    startRoute,
    startPickup,
    addPhotoEvidence,
    addSimulatedEvidence,
    captureSignature,
    finishDelivery,
    addDamageReport,
    removeDamageReport,
    finishPickupReport,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp debe usarse dentro de AppProvider');
  }
  return ctx;
}
