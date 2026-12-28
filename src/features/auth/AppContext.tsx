import React, { createContext, useContext, useState } from 'react';

import {
  MOCK_ALERTS,
  MOCK_FULFILLMENTS,
  MOCK_INVENTORY_LOGS,
  MOCK_ORDERS,
  MOCK_OUTBOX,
  MOCK_PACKAGES,
  MOCK_PRODUCTS,
  MOCK_SHIPPING_ZONES,
  MOCK_USERS,
  MOCK_VEHICLES,
} from '@/data/mockData';
import type {
  AlertItem,
  DamageReportItem,
  EvidenceType,
  Fulfillment,
  InventoryLog,
  Order,
  OutboxMutation,
  Product,
  RentalPackage,
  ShippingZone,
  User,
  UserRole,
  Vehicle,
} from '@/types';

interface AppContextValue {
  // Auth
  currentUser: User | null;
  loginAsRole: (role: UserRole) => void;
  loginWithEmail: (email: string) => UserRole;
  logout: () => void;

  // Data
  users: User[];
  products: Product[];
  packages: RentalPackage[];
  shippingZones: ShippingZone[];
  vehicles: Vehicle[];
  orders: Order[];
  fulfillments: Fulfillment[];
  alerts: AlertItem[];
  inventoryLogs: InventoryLog[];
  outbox: OutboxMutation[];

  // Connectivity simulation (Employee field UX)
  isOnline: boolean;
  toggleOnline: () => void;
  isSyncing: boolean;
  syncOutboxNow: () => void;

  // Admin actions
  confirmPreReservation: (orderId: string) => void;
  cancelOrder: (orderId: string) => void;
  resolveModification: (orderId: string, approve: boolean) => void;
  assignOrderLogistics: (orderId: string, employeeId: string, vehicleId: string) => void;
  closeOrder: (orderId: string) => void;
  resolveEscalation: (orderId: string) => void;
  markAlertRead: (alertId: string) => void;
  addProduct: (input: Omit<Product, 'id'>) => void;
  adjustProductStock: (productId: string, field: 'totalQty' | 'damagedQty' | 'missingQty', delta: number) => void;
  toggleVehicleStatus: (vehicleId: string) => void;

  // Employee actions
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
  startLoading: (fulfillmentId: string) => void;
  startRoute: (fulfillmentId: string) => void;
  addSimulatedEvidence: (
    fulfillmentId: string,
    type: EvidenceType,
    label: string,
    notes?: string
  ) => void;
  captureSignature: (fulfillmentId: string, signedBy: string) => void;
  finishDelivery: (fulfillmentId: string) => void;
  addDamageReport: (
    fulfillmentId: string,
    report: Omit<DamageReportItem, 'id'>
  ) => void;
  finishPickupReport: (fulfillmentId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeMutationId() {
  const part = () => Math.random().toString(16).slice(2, 6);
  return `mut-${part()}-${part()}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users] = useState<User[]>(MOCK_USERS);
  const [products, setProducts] = useState<Product[]>(MOCK_PRODUCTS);
  const [packages] = useState<RentalPackage[]>(MOCK_PACKAGES);
  const [shippingZones] = useState<ShippingZone[]>(MOCK_SHIPPING_ZONES);
  const [vehicles, setVehicles] = useState<Vehicle[]>(MOCK_VEHICLES);
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);
  const [fulfillments, setFulfillments] = useState<Fulfillment[]>(MOCK_FULFILLMENTS);
  const [alerts, setAlerts] = useState<AlertItem[]>(MOCK_ALERTS);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>(MOCK_INVENTORY_LOGS);
  const [outbox, setOutbox] = useState<OutboxMutation[]>(MOCK_OUTBOX);
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  const enqueueMutation = (
    fulfillmentId: string,
    orderFolio: string,
    type: OutboxMutation['type'],
    summary: string,
    localFileLabel: string | null = null
  ) => {
    const mutation: OutboxMutation = {
      clientMutationId: makeMutationId(),
      type,
      fulfillmentId,
      orderFolio,
      summary,
      payloadJson: JSON.stringify({ type, fulfillmentId, orderFolio }),
      localFileLabel,
      status: isOnline ? 'synced' : 'pending',
      retryCount: 0,
      createdAt: new Date().toISOString(),
    };
    setOutbox((prev) => [mutation, ...prev]);
    if (!isOnline) {
      setFulfillments((prev) =>
        prev.map((f) =>
          f.id === fulfillmentId ? { ...f, pendingSyncCount: f.pendingSyncCount + 1 } : f
        )
      );
    }
  };

  const loginAsRole = (role: UserRole) => {
    const found = users.find((u) => u.role === role) ?? users[0];
    setCurrentUser(found);
  };

  const loginWithEmail = (email: string): UserRole => {
    const clean = email.trim().toLowerCase();
    const role: UserRole =
      clean.includes('emp') || clean.includes('miguel') || clean.includes('jorge') || clean.includes('chofer')
        ? 'employee'
        : 'admin';
    loginAsRole(role);
    return role;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const toggleOnline = () => {
    setIsOnline((prev) => !prev);
  };

  const syncOutboxNow = () => {
    const hasPending = outbox.some((m) => m.status === 'pending' || m.status === 'failed');
    if (!hasPending || isSyncing) return;
    setIsSyncing(true);
    setOutbox((prev) =>
      prev.map((m) => (m.status === 'pending' || m.status === 'failed' ? { ...m, status: 'syncing' } : m))
    );
    setTimeout(() => {
      setOutbox((prev) =>
        prev.map((m) => (m.status === 'syncing' ? { ...m, status: 'synced' } : m))
      );
      setFulfillments((prev) => prev.map((f) => ({ ...f, pendingSyncCount: 0 })));
      setIsSyncing(false);
    }, 800);
  };

  const confirmPreReservation = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'confirmed',
              depositPaid: Math.round(o.totalAmount * 0.5),
              balanceDue: Math.round(o.totalAmount * 0.5),
              expiresAt: undefined,
            }
          : o
      )
    );
    setAlerts((prev) =>
      prev.map((a) => (a.orderId === orderId && a.type === 'expiring_soon' ? { ...a, read: true } : a))
    );
  };

  const cancelOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled', expiresAt: undefined } : o))
    );
  };

  const resolveModification = (orderId: string, approve: boolean) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId || !o.modificationRequest) return o;
        if (!approve) {
          return {
            ...o,
            modificationRequest: { ...o.modificationRequest, status: 'rejected' },
          };
        }
        const diff = o.modificationRequest.proposedTotal - o.modificationRequest.originalTotal;
        return {
          ...o,
          items: o.modificationRequest.proposedItems,
          totalAmount: o.modificationRequest.proposedTotal,
          balanceDue: o.balanceDue + diff,
          modificationRequest: { ...o.modificationRequest, status: 'approved' },
        };
      })
    );
    setAlerts((prev) =>
      prev.map((a) => (a.orderId === orderId && a.type === 'modification' ? { ...a, read: true } : a))
    );
  };

  const assignOrderLogistics = (orderId: string, employeeId: string, vehicleId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status: 'assigned', assignedEmployeeId: employeeId, assignedVehicleId: vehicleId }
          : o
      )
    );

    const exists = fulfillments.some((f) => f.orderId === orderId);
    if (!exists) {
      const checklist = order.items.map((item, idx) => ({
        id: `${orderId}-chk-${idx}`,
        productId: item.productId,
        name: item.name,
        expectedQty: item.quantity,
        checkedQty: item.quantity,
        done: false,
      }));
      const newFulfillment: Fulfillment = {
        id: `ful-${Date.now()}`,
        orderId: order.id,
        orderFolio: order.folio,
        customerName: order.customer.name,
        customerPhone: order.customer.phone,
        eventAddress: order.eventAddress,
        zoneName: order.zoneName,
        lat: order.lat,
        lng: order.lng,
        taskType: 'delivery',
        status: 'assigned',
        vehicleId,
        employeeId,
        scheduledAt: order.blockedFrom,
        scheduledTimeLabel: order.eventTimeLabel.split('–')[0]?.trim() || '10:00 AM',
        notes: order.customer.notes,
        loadingChecklist: checklist,
        deliveryChecklist: checklist.map((c) => ({ ...c, id: `d-${c.id}` })),
        pickupChecklist: [],
        hasSignature: false,
        damageReports: [],
        evidences: [],
        pendingSyncCount: 0,
      };
      setFulfillments((prev) => [newFulfillment, ...prev]);
    }
  };

  const closeOrder = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'closed', balanceDue: 0 } : o))
    );
    setFulfillments((prev) =>
      prev.map((f) => (f.orderId === orderId ? { ...f, status: 'completed' } : f))
    );
    setAlerts((prev) =>
      prev.map((a) => (a.orderId === orderId && a.type === 'damage_report' ? { ...a, read: true } : a))
    );
  };

  const resolveEscalation = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, escalated: false } : o))
    );
    setAlerts((prev) =>
      prev.map((a) => (a.orderId === orderId && a.type === 'escalated' ? { ...a, read: true } : a))
    );
  };

  const markAlertRead = (alertId: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, read: true } : a)));
  };

  const addProduct = (input: Omit<Product, 'id'>) => {
    const newProd: Product = { ...input, id: `prod-${Date.now()}` };
    setProducts((prev) => [newProd, ...prev]);
  };

  const adjustProductStock = (
    productId: string,
    field: 'totalQty' | 'damagedQty' | 'missingQty',
    delta: number
  ) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const nextVal = Math.max(0, p[field] + delta);
        return { ...p, [field]: nextVal };
      })
    );
  };

  const toggleVehicleStatus = (vehicleId: string) => {
    const order: Vehicle['status'][] = ['disponible', 'en_ruta', 'mantenimiento'];
    setVehicles((prev) =>
      prev.map((v) => {
        if (v.id !== vehicleId) return v;
        const next = order[(order.indexOf(v.status) + 1) % order.length];
        return { ...v, status: next };
      })
    );
  };

  const toggleChecklistItem = (
    fulfillmentId: string,
    phase: 'loading' | 'delivery' | 'pickup',
    itemId: string
  ) => {
    const key =
      phase === 'loading'
        ? 'loadingChecklist'
        : phase === 'delivery'
          ? 'deliveryChecklist'
          : 'pickupChecklist';

    setFulfillments((prev) =>
      prev.map((f) => {
        if (f.id !== fulfillmentId) return f;
        return {
          ...f,
          [key]: f[key].map((item) => (item.id === itemId ? { ...item, done: !item.done } : item)),
        };
      })
    );
  };

  const updateChecklistQty = (
    fulfillmentId: string,
    phase: 'loading' | 'delivery' | 'pickup',
    itemId: string,
    qty: number
  ) => {
    const key =
      phase === 'loading'
        ? 'loadingChecklist'
        : phase === 'delivery'
          ? 'deliveryChecklist'
          : 'pickupChecklist';

    setFulfillments((prev) =>
      prev.map((f) => {
        if (f.id !== fulfillmentId) return f;
        return {
          ...f,
          [key]: f[key].map((item) =>
            item.id === itemId ? { ...item, checkedQty: Math.max(0, qty) } : item
          ),
        };
      })
    );
  };

  const startLoading = (fulfillmentId: string) => {
    const f = fulfillments.find((x) => x.id === fulfillmentId);
    if (!f) return;
    setFulfillments((prev) =>
      prev.map((item) => (item.id === fulfillmentId ? { ...item, status: 'loading' } : item))
    );
    setOrders((prev) =>
      prev.map((o) => (o.id === f.orderId ? { ...o, status: 'loading' } : o))
    );
  };

  const startRoute = (fulfillmentId: string) => {
    const f = fulfillments.find((x) => x.id === fulfillmentId);
    if (!f) return;
    setFulfillments((prev) =>
      prev.map((item) => (item.id === fulfillmentId ? { ...item, status: 'in_route' } : item))
    );
    setOrders((prev) =>
      prev.map((o) => (o.id === f.orderId ? { ...o, status: 'in_route' } : o))
    );
    enqueueMutation(
      fulfillmentId,
      f.orderFolio,
      'COMPLETE_LOADING',
      `Carga completada y salida a ruta · ${f.orderFolio}`
    );
  };

  const addSimulatedEvidence = (
    fulfillmentId: string,
    type: EvidenceType,
    label: string,
    notes?: string
  ) => {
    const f = fulfillments.find((x) => x.id === fulfillmentId);
    if (!f) return;
    const ev = {
      id: `ev-${Date.now()}`,
      fulfillmentId,
      type,
      label,
      notes,
      timestamp: new Date().toISOString(),
      localOnly: !isOnline,
    };
    setFulfillments((prev) =>
      prev.map((item) =>
        item.id === fulfillmentId ? { ...item, evidences: [ev, ...item.evidences] } : item
      )
    );
    setOrders((prev) =>
      prev.map((o) => (o.id === f.orderId ? { ...o, evidences: [ev, ...o.evidences] } : o))
    );
    enqueueMutation(
      fulfillmentId,
      f.orderFolio,
      'UPLOAD_EVIDENCE',
      `Evidencia (${type}): ${label}`,
      `evidencia_${type}_${f.orderFolio.toLowerCase()}.jpg (310 KB)`
    );
  };

  const captureSignature = (fulfillmentId: string, signedBy: string) => {
    setFulfillments((prev) =>
      prev.map((item) =>
        item.id === fulfillmentId
          ? { ...item, hasSignature: true, signedBy: signedBy.trim() || item.customerName }
          : item
      )
    );
  };

  const finishDelivery = (fulfillmentId: string) => {
    const f = fulfillments.find((x) => x.id === fulfillmentId);
    if (!f) return;
    setFulfillments((prev) =>
      prev.map((item) => (item.id === fulfillmentId ? { ...item, status: 'delivered' } : item))
    );
    setOrders((prev) =>
      prev.map((o) => (o.id === f.orderId ? { ...o, status: 'delivered' } : o))
    );
    enqueueMutation(
      fulfillmentId,
      f.orderFolio,
      'COMPLETE_DELIVERY',
      `Entrega finalizada${!isOnline ? ' (en cola offline)' : ''} · ${f.orderFolio}`
    );
  };

  const addDamageReport = (fulfillmentId: string, report: Omit<DamageReportItem, 'id'>) => {
    const f = fulfillments.find((x) => x.id === fulfillmentId);
    if (!f) return;
    const item: DamageReportItem = { ...report, id: `dr-${Date.now()}` };
    setFulfillments((prev) =>
      prev.map((x) =>
        x.id === fulfillmentId ? { ...x, damageReports: [item, ...x.damageReports] } : x
      )
    );
    setOrders((prev) =>
      prev.map((o) =>
        o.id === f.orderId ? { ...o, damageReports: [item, ...o.damageReports] } : o
      )
    );
    const newLog: InventoryLog = {
      id: `log-${Date.now()}`,
      productId: report.productId,
      productName: report.productName,
      type: report.kind === 'damaged' ? 'damage' : 'missing',
      quantityDelta: -report.quantity,
      orderFolio: f.orderFolio,
      reason: report.notes,
      hasEvidence: report.hasPhoto,
      createdAt: 'Ahora mismo',
      authorName: currentUser?.name ?? 'Repartidor',
    };
    setInventoryLogs((prev) => [newLog, ...prev]);
    enqueueMutation(
      fulfillmentId,
      f.orderFolio,
      'REPORT_PICKUP_DAMAGE',
      `Reporte ${report.kind === 'damaged' ? 'daño' : 'faltante'}: ${report.quantity} ${report.productName}`,
      report.hasPhoto ? `damage_${f.orderFolio.toLowerCase()}.jpg (290 KB)` : null
    );
  };

  const finishPickupReport = (fulfillmentId: string) => {
    const f = fulfillments.find((x) => x.id === fulfillmentId);
    if (!f) return;
    setFulfillments((prev) =>
      prev.map((item) => (item.id === fulfillmentId ? { ...item, status: 'completed' } : item))
    );
    setOrders((prev) =>
      prev.map((o) => (o.id === f.orderId ? { ...o, status: 'in_pickup' } : o))
    );
    enqueueMutation(
      fulfillmentId,
      f.orderFolio,
      'REPORT_PICKUP_DAMAGE',
      `Reporte final de recolección listo para cierre · ${f.orderFolio}`
    );
  };

  const value: AppContextValue = {
    currentUser,
    loginAsRole,
    loginWithEmail,
    logout,
    users,
    products,
    packages,
    shippingZones,
    vehicles,
    orders,
    fulfillments,
    alerts,
    inventoryLogs,
    outbox,
    isOnline,
    toggleOnline,
    isSyncing,
    syncOutboxNow,
    confirmPreReservation,
    cancelOrder,
    resolveModification,
    assignOrderLogistics,
    closeOrder,
    resolveEscalation,
    markAlertRead,
    addProduct,
    adjustProductStock,
    toggleVehicleStatus,
    toggleChecklistItem,
    updateChecklistQty,
    startLoading,
    startRoute,
    addSimulatedEvidence,
    captureSignature,
    finishDelivery,
    addDamageReport,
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
