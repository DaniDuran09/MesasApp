import {
  ApiClientError,
  ApiCustomer,
  ApiFulfillment,
  ApiInventoryLog,
  ApiOrder,
  ApiOrderEvidence,
  ApiProduct,
  ApiShippingZone,
  ApiTenant,
  ApiUser,
  ApiVehicle,
  AssignOrderRequest,
  AuthResponse,
  ChecklistStatus,
  CloseOrderRequest,
  CreateEvidenceRequest,
  CreateProductRequest,
  CreateShippingZoneRequest,
  CreateVehicleRequest,
  DownloadUrlResponse,
  HealthResponse,
  InventoryAdjustRequest,
  InventoryAdjustResponse,
  LoginRequest,
  OrderStatus,
  PreReserveRequest,
  QuoteRequest,
  QuoteResponse,
  RefreshResponse,
  SupportedImageMimeType,
  UpdateOrderStatusRequest,
  UpdateProductRequest,
  UploadUrlResponse,
  UserRole,
  canTransitionOrderStatus,
  toDecimalString,
  toMoneyNumber,
} from '../types/api';

interface MockUserRecord extends ApiUser {
  password: string;
}

interface TenantStore {
  tenant: ApiTenant;
  users: MockUserRecord[];
  products: ApiProduct[];
  shippingZones: ApiShippingZone[];
  vehicles: ApiVehicle[];
  customers: ApiCustomer[];
  orders: ApiOrder[];
  inventoryLogs: ApiInventoryLog[];
  idempotentOrders: Map<string, string>;
  clientMutationIds: Set<string>;
  nextFolioNumber: number;
}

const SUPPORTED_IMAGE_MIME_TYPES: SupportedImageMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

function isoOffsetMinutes(minutes: number): string {
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

function createInitialTenants(): Map<string, TenantStore> {
  const tenants = new Map<string, TenantStore>();

  const tenantA: ApiTenant = {
    id: 'tenant-la-estrella',
    name: 'Eventos La Estrella',
    slug: 'eventos-la-estrella',
  };

  const usersA: MockUserRecord[] = [
    {
      id: 'usr-admin-1',
      tenantId: tenantA.id,
      name: 'Carlos Mendoza',
      email: 'admin@laestrella.test',
      password: 'Admin123!',
      role: 'admin',
      phone: '33 1200 4500',
      isActive: true,
      tenant: tenantA,
    },
    {
      id: 'usr-super-1',
      tenantId: tenantA.id,
      name: 'Dirección General (Superadmin)',
      email: 'superadmin@laestrella.test',
      password: 'Admin123!',
      role: 'superadmin',
      phone: '33 1200 4599',
      isActive: true,
      tenant: tenantA,
    },
    {
      id: 'usr-emp-1',
      tenantId: tenantA.id,
      name: 'Miguel Hernández',
      email: 'chofer@laestrella.test',
      password: 'Chofer123!',
      role: 'employee',
      phone: '33 1980 2211',
      isActive: true,
      tenant: tenantA,
    },
    {
      id: 'usr-emp-2',
      tenantId: tenantA.id,
      name: 'Jorge Ramírez',
      email: 'jorge@laestrella.test',
      password: 'Chofer123!',
      role: 'employee',
      phone: '33 1455 8890',
      isActive: true,
      tenant: tenantA,
    },
  ];

  const productsA: ApiProduct[] = [
    {
      id: 'prod-1',
      tenantId: tenantA.id,
      name: 'Silla Tiffany Blanca',
      sku: 'SIL-TIF-01',
      category: 'Sillas',
      description: 'Silla clásica de resina blanca con cojín vinipiel.',
      totalStock: 420,
      damagedQty: 14,
      missingQty: 4,
      dailyPrice: '28.00',
      extraDayRate: '18.00',
      bufferHours: 4,
      active: true,
    },
    {
      id: 'prod-2',
      tenantId: tenantA.id,
      name: 'Silla Plegable Resina',
      sku: 'SIL-PLG-02',
      category: 'Sillas',
      description: 'Silla plegable alto tráfico blanca para jardín o salón.',
      totalStock: 600,
      damagedQty: 10,
      missingQty: 6,
      dailyPrice: '14.00',
      extraDayRate: '9.00',
      bufferHours: 3,
      active: true,
    },
    {
      id: 'prod-3',
      tenantId: tenantA.id,
      name: 'Mesa Redonda 10 personas',
      sku: 'MES-RED-10',
      category: 'Mesas',
      description: 'Mesa redonda de 1.50 m de diámetro para 10 comensales.',
      totalStock: 55,
      damagedQty: 2,
      missingQty: 0,
      dailyPrice: '145.00',
      extraDayRate: '95.00',
      bufferHours: 4,
      active: true,
    },
    {
      id: 'prod-4',
      tenantId: tenantA.id,
      name: 'Mesa Tablón Rectangular',
      sku: 'MES-TAB-24',
      category: 'Mesas',
      description: 'Tablón rectangular de 2.40 m con patas plegables.',
      totalStock: 70,
      damagedQty: 3,
      missingQty: 1,
      dailyPrice: '120.00',
      extraDayRate: '80.00',
      bufferHours: 4,
      active: true,
    },
    {
      id: 'prod-5',
      tenantId: tenantA.id,
      name: 'Mantel Blanco Imperial',
      sku: 'MAN-IMP-01',
      category: 'Mantelería',
      description: 'Mantel blanco poliéster premium lavado y planchado.',
      totalStock: 110,
      damagedQty: 5,
      missingQty: 3,
      dailyPrice: '65.00',
      extraDayRate: '40.00',
      bufferHours: 12,
      active: true,
    },
    {
      id: 'prod-6',
      tenantId: tenantA.id,
      name: 'Vajilla Porcelana (Juego)',
      sku: 'VAJ-POR-01',
      category: 'Accesorios',
      description: 'Plato base, plato fuerte, tenedor y cuchillo acero inox.',
      totalStock: 350,
      damagedQty: 8,
      missingQty: 9,
      dailyPrice: '45.00',
      extraDayRate: '25.00',
      bufferHours: 8,
      active: true,
    },
    {
      id: 'prod-7',
      tenantId: tenantA.id,
      name: 'Toldo Araña 6x6 m',
      sku: 'TOL-ARA-66',
      category: 'Toldos',
      description: 'Lona impermeable blanca UV con estructura modular.',
      totalStock: 12,
      damagedQty: 1,
      missingQty: 0,
      dailyPrice: '1350.00',
      extraDayRate: '850.00',
      bufferHours: 6,
      active: true,
    },
  ];

  const shippingZonesA: ApiShippingZone[] = [
    {
      id: 'zone-1',
      tenantId: tenantA.id,
      name: 'Centro y Americana',
      postalCodes: ['44100', '44140', '44160'],
      neighborhoods: ['Americana', 'Centro', 'Chapalita', 'Ladrón de Guevara'],
      flatFee: '250.00',
      extraKmFee: '18.00',
      maneuverFee: '150.00',
    },
    {
      id: 'zone-2',
      tenantId: tenantA.id,
      name: 'Zapopan Norte / Andares',
      postalCodes: ['45110', '45116', '45120', '45130'],
      neighborhoods: ['Andares', 'Puerta de Hierro', 'Valle Real', 'Patria'],
      flatFee: '380.00',
      extraKmFee: '22.00',
      maneuverFee: '200.00',
    },
    {
      id: 'zone-3',
      tenantId: tenantA.id,
      name: 'Quintas y Jardines (Periferia)',
      postalCodes: ['45640', '45645', '45650'],
      neighborhoods: ['Tlajomulco', 'Santa Anita', 'El Palomar', 'La Rioja'],
      flatFee: '650.00',
      extraKmFee: '28.00',
      maneuverFee: '280.00',
    },
  ];

  const vehiclesA: ApiVehicle[] = [
    {
      id: 'veh-1',
      tenantId: tenantA.id,
      plates: 'JRT-4821',
      model: 'Nissan NP300 Caja Seca',
      capacityNotes: 'Capacidad 220 sillas o 15 mesas redondas',
      defaultDriverId: 'usr-emp-1',
      defaultDriver: {
        id: 'usr-emp-1',
        name: 'Miguel Hernández',
        email: 'chofer@laestrella.test',
        phone: '33 1980 2211',
      },
      active: true,
    },
    {
      id: 'veh-2',
      tenantId: tenantA.id,
      plates: 'GDL-9034',
      model: 'Ford Transit Van Larga',
      capacityNotes: 'Capacidad 150 sillas + mantelería y vajilla',
      defaultDriverId: 'usr-emp-2',
      defaultDriver: {
        id: 'usr-emp-2',
        name: 'Jorge Ramírez',
        email: 'jorge@laestrella.test',
        phone: '33 1455 8890',
      },
      active: true,
    },
    {
      id: 'veh-3',
      tenantId: tenantA.id,
      plates: 'JAL-1187',
      model: 'Isuzu ELF 300',
      capacityNotes: 'Unidad para toldos 6x6 m y eventos masivos',
      defaultDriverId: null,
      defaultDriver: null,
      active: true,
    },
  ];

  const customersA: ApiCustomer[] = [
    {
      id: 'cust-1',
      tenantId: tenantA.id,
      waId: '5213310203040',
      name: 'Sofía Castillo Méndez',
      phone: '33 1020 3040',
      email: 'sofia.castillo@example.com',
      isAnonymized: false,
    },
    {
      id: 'cust-2',
      tenantId: tenantA.id,
      waId: '5213388776655',
      name: 'Alejandro Ruiz Navarro',
      phone: '33 8877 6655',
      email: 'alejandro.ruiz@example.com',
      isAnonymized: false,
    },
    {
      id: 'cust-3',
      tenantId: tenantA.id,
      waId: '5213344332211',
      name: 'Valeria Ortega Paredes',
      phone: '33 4433 2211',
      email: 'valeria.ortega@example.com',
      isAnonymized: false,
    },
    {
      id: 'cust-4',
      tenantId: tenantA.id,
      waId: '5213377881199',
      name: 'Fernando Gómez Luna',
      phone: '33 7788 1199',
      email: null,
      isAnonymized: false,
    },
    {
      id: 'cust-5',
      tenantId: tenantA.id,
      waId: '5213366223344',
      name: 'Lucía Fernández Torres',
      phone: '33 6622 3344',
      email: null,
      isAnonymized: false,
    },
    {
      id: 'cust-6',
      tenantId: tenantA.id,
      waId: '5213333009988',
      name: 'Roberto Díaz Salas',
      phone: '33 3300 9988',
      email: null,
      isAnonymized: false,
    },
    {
      id: 'cust-7',
      tenantId: tenantA.id,
      waId: '5213350506060',
      name: 'Mariana Campos León',
      phone: '33 5050 6060',
      email: null,
      isAnonymized: false,
    },
    {
      id: 'cust-8',
      tenantId: tenantA.id,
      waId: '5213311223344',
      name: 'Patricia Morales Vega',
      phone: '33 1122 3344',
      email: null,
      isAnonymized: false,
    },
  ];

  const findProd = (id: string) => productsA.find((p) => p.id === id) ?? null;

  const ordersA: ApiOrder[] = [
    {
      id: 'ord-101',
      tenantId: tenantA.id,
      customerId: 'cust-1',
      folio: 'SA-1042',
      status: 'pre_reserved',
      eventStart: isoOffsetMinutes(24 * 60),
      eventEnd: isoOffsetMinutes(32 * 60),
      eventAddress: 'Av. Paseo Royal Country 450, Zapopan',
      lat: 20.7114,
      lng: -103.4112,
      deliveryNotes: 'Entregar en terraza piso 2. Hay elevador de carga.',
      subtotalAmount: '3920.00',
      shippingFee: '380.00',
      maneuverFee: '120.00',
      totalAmount: '4420.00',
      balanceDue: '4420.00',
      expiresAt: isoOffsetMinutes(28),
      createdAt: isoOffsetMinutes(-90),
      customer: customersA[0],
      items: [
        {
          id: 'oi-1',
          orderId: 'ord-101',
          productId: 'prod-1',
          quantity: 80,
          unitPrice: '28.00',
          product: findProd('prod-1'),
        },
        {
          id: 'oi-2',
          orderId: 'ord-101',
          productId: 'prod-3',
          quantity: 8,
          unitPrice: '145.00',
          product: findProd('prod-3'),
        },
        {
          id: 'oi-3',
          orderId: 'ord-101',
          productId: 'prod-5',
          quantity: 8,
          unitPrice: '65.00',
          product: findProd('prod-5'),
        },
      ],
      fulfillments: [],
      evidences: [],
    },
    {
      id: 'ord-102',
      tenantId: tenantA.id,
      customerId: 'cust-2',
      folio: 'SA-1041',
      status: 'confirmed',
      eventStart: isoOffsetMinutes(18 * 60),
      eventEnd: isoOffsetMinutes(28 * 60),
      eventAddress: 'Quinta Los Olivos, Camino Real 845, Tlajomulco',
      lat: 20.4731,
      lng: -103.4472,
      deliveryNotes: 'Terreno con pasto; llevar estacas para toldo.',
      subtotalAmount: '5600.00',
      shippingFee: '650.00',
      maneuverFee: '220.00',
      totalAmount: '6470.00',
      balanceDue: '3235.00',
      expiresAt: null,
      createdAt: isoOffsetMinutes(-360),
      customer: customersA[1],
      items: [
        {
          id: 'oi-4',
          orderId: 'ord-102',
          productId: 'prod-1',
          quantity: 100,
          unitPrice: '28.00',
          product: findProd('prod-1'),
        },
        {
          id: 'oi-5',
          orderId: 'ord-102',
          productId: 'prod-3',
          quantity: 10,
          unitPrice: '145.00',
          product: findProd('prod-3'),
        },
        {
          id: 'oi-6',
          orderId: 'ord-102',
          productId: 'prod-7',
          quantity: 1,
          unitPrice: '1350.00',
          product: findProd('prod-7'),
        },
      ],
      fulfillments: [],
      evidences: [],
    },
    {
      id: 'ord-103',
      tenantId: tenantA.id,
      customerId: 'cust-3',
      folio: 'SA-1039',
      status: 'assigned',
      eventStart: isoOffsetMinutes(120),
      eventEnd: isoOffsetMinutes(660),
      eventAddress: 'Calle Libertad 1420, Col. Americana, GDL',
      lat: 20.6722,
      lng: -103.3688,
      deliveryNotes: 'Tocar timbre #2. Estacionamiento sobre calle.',
      subtotalAmount: '2450.00',
      shippingFee: '250.00',
      maneuverFee: '0.00',
      totalAmount: '2700.00',
      balanceDue: '1350.00',
      expiresAt: null,
      createdAt: isoOffsetMinutes(-920),
      customer: customersA[2],
      items: [
        {
          id: 'oi-7',
          orderId: 'ord-103',
          productId: 'prod-1',
          quantity: 50,
          unitPrice: '28.00',
          product: findProd('prod-1'),
        },
        {
          id: 'oi-8',
          orderId: 'ord-103',
          productId: 'prod-3',
          quantity: 5,
          unitPrice: '145.00',
          product: findProd('prod-3'),
        },
        {
          id: 'oi-9',
          orderId: 'ord-103',
          productId: 'prod-5',
          quantity: 5,
          unitPrice: '65.00',
          product: findProd('prod-5'),
        },
      ],
      fulfillments: [
        {
          id: 'ful-201',
          orderId: 'ord-103',
          employeeId: 'usr-emp-1',
          vehicleId: 'veh-1',
          type: 'delivery',
          scheduledAt: isoOffsetMinutes(90),
          checklistStatus: 'pending',
          checklistData: {
            loadedItems: { 'prod-1': false, 'prod-3': false, 'prod-5': false },
          },
          employee: { id: 'usr-emp-1', name: 'Miguel Hernández', email: 'chofer@laestrella.test' },
          vehicle: { id: 'veh-1', plates: 'JRT-4821', model: 'Nissan NP300 Caja Seca' },
        },
      ],
      evidences: [],
    },
    {
      id: 'ord-104',
      tenantId: tenantA.id,
      customerId: 'cust-4',
      folio: 'SA-1038',
      status: 'in_route',
      eventStart: isoOffsetMinutes(60),
      eventEnd: isoOffsetMinutes(720),
      eventAddress: 'Paseo de las Magnolias 218, Zapopan',
      lat: 20.7204,
      lng: -103.3881,
      deliveryNotes: 'Dejar mesas bajo cochera techada.',
      subtotalAmount: '1560.00',
      shippingFee: '380.00',
      maneuverFee: '0.00',
      totalAmount: '1940.00',
      balanceDue: '0.00',
      expiresAt: null,
      createdAt: isoOffsetMinutes(-1240),
      customer: customersA[3],
      items: [
        {
          id: 'oi-10',
          orderId: 'ord-104',
          productId: 'prod-2',
          quantity: 60,
          unitPrice: '14.00',
          product: findProd('prod-2'),
        },
        {
          id: 'oi-11',
          orderId: 'ord-104',
          productId: 'prod-4',
          quantity: 6,
          unitPrice: '120.00',
          product: findProd('prod-4'),
        },
      ],
      fulfillments: [
        {
          id: 'ful-202',
          orderId: 'ord-104',
          employeeId: 'usr-emp-1',
          vehicleId: 'veh-1',
          type: 'delivery',
          scheduledAt: isoOffsetMinutes(-15),
          startedAt: isoOffsetMinutes(-40),
          checklistStatus: 'in_progress',
          checklistData: {
            loadedItems: { 'prod-2': true, 'prod-4': true },
          },
          employee: { id: 'usr-emp-1', name: 'Miguel Hernández', email: 'chofer@laestrella.test' },
          vehicle: { id: 'veh-1', plates: 'JRT-4821', model: 'Nissan NP300 Caja Seca' },
        },
      ],
      evidences: [],
    },
    {
      id: 'ord-109',
      tenantId: tenantA.id,
      customerId: 'cust-4',
      folio: 'SA-1037',
      status: 'delivered',
      eventStart: isoOffsetMinutes(-600),
      eventEnd: isoOffsetMinutes(-60),
      eventAddress: 'Av. Sebastián Bach 5120, La Estancia, Zapopan',
      lat: 20.6789,
      lng: -103.4281,
      deliveryNotes: 'Listo para iniciar recolección al finalizar el brunch.',
      subtotalAmount: '1480.00',
      shippingFee: '380.00',
      maneuverFee: '0.00',
      totalAmount: '1860.00',
      balanceDue: '0.00',
      expiresAt: null,
      createdAt: isoOffsetMinutes(-1800),
      customer: customersA[3],
      items: [
        {
          id: 'oi-20',
          orderId: 'ord-109',
          productId: 'prod-1',
          quantity: 30,
          unitPrice: '28.00',
          product: findProd('prod-1'),
        },
        {
          id: 'oi-21',
          orderId: 'ord-109',
          productId: 'prod-4',
          quantity: 4,
          unitPrice: '120.00',
          product: findProd('prod-4'),
        },
      ],
      fulfillments: [
        {
          id: 'ful-204',
          orderId: 'ord-109',
          employeeId: 'usr-emp-1',
          vehicleId: 'veh-1',
          type: 'delivery',
          scheduledAt: isoOffsetMinutes(-630),
          startedAt: isoOffsetMinutes(-660),
          completedAt: isoOffsetMinutes(-605),
          checklistStatus: 'completed',
          checklistData: {
            loadedItems: { 'prod-1': true, 'prod-4': true },
          },
          employee: { id: 'usr-emp-1', name: 'Miguel Hernández', email: 'chofer@laestrella.test' },
          vehicle: { id: 'veh-1', plates: 'JRT-4821', model: 'Nissan NP300 Caja Seca' },
        },
      ],
      evidences: [
        {
          id: 'ev-del-109',
          orderId: 'ord-109',
          fulfillmentId: 'ful-204',
          fileKey: 'orders/ord-109/delivery-demo.jpg',
          evidenceType: 'delivery',
          capturedAt: isoOffsetMinutes(-605),
          metadata: { label: 'Montaje entregado en cochera' },
        },
      ],
    },
    {
      id: 'ord-105',
      tenantId: tenantA.id,
      customerId: 'cust-5',
      folio: 'SA-1035',
      status: 'in_pickup',
      eventStart: isoOffsetMinutes(-1800),
      eventEnd: isoOffsetMinutes(-300),
      eventAddress: 'Jardín Santa Elena, Av. Patria 912, Zapopan',
      lat: 20.6929,
      lng: -103.4184,
      deliveryNotes: 'Revisar 3 sillas reportadas con pata floja al momento de recolección.',
      subtotalAmount: '3500.00',
      shippingFee: '380.00',
      maneuverFee: '150.00',
      totalAmount: '4030.00',
      balanceDue: '0.00',
      expiresAt: null,
      createdAt: isoOffsetMinutes(-2600),
      customer: customersA[4],
      items: [
        {
          id: 'oi-12',
          orderId: 'ord-105',
          productId: 'prod-1',
          quantity: 40,
          unitPrice: '28.00',
          product: findProd('prod-1'),
        },
        {
          id: 'oi-13',
          orderId: 'ord-105',
          productId: 'prod-3',
          quantity: 4,
          unitPrice: '145.00',
          product: findProd('prod-3'),
        },
        {
          id: 'oi-14',
          orderId: 'ord-105',
          productId: 'prod-6',
          quantity: 40,
          unitPrice: '45.00',
          product: findProd('prod-6'),
        },
      ],
      fulfillments: [
        {
          id: 'ful-203',
          orderId: 'ord-105',
          employeeId: 'usr-emp-1',
          vehicleId: 'veh-1',
          type: 'pickup',
          scheduledAt: isoOffsetMinutes(-60),
          startedAt: isoOffsetMinutes(-45),
          checklistStatus: 'in_progress',
          checklistData: {
            notes: '3 sillas con pata trasera rota y 2 juegos de vajilla faltantes.',
          },
          employee: { id: 'usr-emp-1', name: 'Miguel Hernández', email: 'chofer@laestrella.test' },
          vehicle: { id: 'veh-1', plates: 'JRT-4821', model: 'Nissan NP300 Caja Seca' },
        },
      ],
      evidences: [
        {
          id: 'ev-1',
          orderId: 'ord-105',
          fulfillmentId: 'ful-203',
          fileKey: 'orders/ord-105/entrega-jardin.jpg',
          evidenceType: 'delivery',
          capturedAt: isoOffsetMinutes(-1440),
          metadata: { label: 'Entrega en jardín completada' },
        },
        {
          id: 'ev-2',
          orderId: 'ord-105',
          fulfillmentId: 'ful-203',
          fileKey: 'orders/ord-105/dano-sillas.jpg',
          evidenceType: 'damage',
          capturedAt: isoOffsetMinutes(-35),
          metadata: {
            label: '3 sillas con pata rota',
            itemName: 'Silla Tiffany Blanca',
            quantityAffected: 3,
            notes: 'Se encontraron apiladas junto a la barra de bebidas.',
          },
        },
      ],
    },
    {
      id: 'ord-106',
      tenantId: tenantA.id,
      customerId: 'cust-6',
      folio: 'SA-1043',
      status: 'pre_reserved',
      eventStart: isoOffsetMinutes(48 * 60),
      eventEnd: isoOffsetMinutes(57 * 60),
      eventAddress: 'Privada del Bosque 44, Zapopan',
      lat: 20.7082,
      lng: -103.4215,
      deliveryNotes: 'Cliente solicita entrega antes de las 8:00 AM y pago en efectivo al montar.',
      subtotalAmount: '1040.00',
      shippingFee: '380.00',
      maneuverFee: '0.00',
      totalAmount: '1420.00',
      balanceDue: '1420.00',
      expiresAt: isoOffsetMinutes(155),
      createdAt: isoOffsetMinutes(-25),
      customer: customersA[5],
      items: [
        {
          id: 'oi-15',
          orderId: 'ord-106',
          productId: 'prod-2',
          quantity: 40,
          unitPrice: '14.00',
          product: findProd('prod-2'),
        },
        {
          id: 'oi-16',
          orderId: 'ord-106',
          productId: 'prod-4',
          quantity: 4,
          unitPrice: '120.00',
          product: findProd('prod-4'),
        },
      ],
      fulfillments: [],
      evidences: [],
    },
    {
      id: 'ord-107',
      tenantId: tenantA.id,
      customerId: 'cust-7',
      folio: 'SA-1031',
      status: 'closed',
      eventStart: isoOffsetMinutes(-4320),
      eventEnd: isoOffsetMinutes(-3780),
      eventAddress: 'Av. México 2400, Col. Ladrón de Guevara',
      lat: 20.6844,
      lng: -103.3761,
      deliveryNotes: null,
      subtotalAmount: '1275.00',
      shippingFee: '250.00',
      maneuverFee: '0.00',
      totalAmount: '1525.00',
      balanceDue: '0.00',
      expiresAt: null,
      createdAt: isoOffsetMinutes(-5000),
      customer: customersA[6],
      items: [
        {
          id: 'oi-17',
          orderId: 'ord-107',
          productId: 'prod-1',
          quantity: 30,
          unitPrice: '28.00',
          product: findProd('prod-1'),
        },
        {
          id: 'oi-18',
          orderId: 'ord-107',
          productId: 'prod-3',
          quantity: 3,
          unitPrice: '145.00',
          product: findProd('prod-3'),
        },
      ],
      fulfillments: [
        {
          id: 'ful-207',
          orderId: 'ord-107',
          employeeId: 'usr-emp-2',
          vehicleId: 'veh-2',
          type: 'pickup',
          scheduledAt: isoOffsetMinutes(-3700),
          startedAt: isoOffsetMinutes(-3700),
          completedAt: isoOffsetMinutes(-3650),
          checklistStatus: 'completed',
          employee: { id: 'usr-emp-2', name: 'Jorge Ramírez', email: 'jorge@laestrella.test' },
          vehicle: { id: 'veh-2', plates: 'GDL-9034', model: 'Ford Transit Van Larga' },
        },
      ],
      evidences: [],
    },
    {
      id: 'ord-108',
      tenantId: tenantA.id,
      customerId: 'cust-8',
      folio: 'SA-1028',
      status: 'expired',
      eventStart: isoOffsetMinutes(-5000),
      eventEnd: isoOffsetMinutes(-4600),
      eventAddress: 'Av. Guadalupe 1850, Chapalita',
      lat: 20.6641,
      lng: -103.4044,
      deliveryNotes: null,
      subtotalAmount: '700.00',
      shippingFee: '250.00',
      maneuverFee: '0.00',
      totalAmount: '950.00',
      balanceDue: '950.00',
      expiresAt: isoOffsetMinutes(-4900),
      createdAt: isoOffsetMinutes(-5100),
      customer: customersA[7],
      items: [
        {
          id: 'oi-19',
          orderId: 'ord-108',
          productId: 'prod-2',
          quantity: 50,
          unitPrice: '14.00',
          product: findProd('prod-2'),
        },
      ],
      fulfillments: [],
      evidences: [],
    },
  ];

  const logsA: ApiInventoryLog[] = [
    {
      id: 'log-1',
      tenantId: tenantA.id,
      productId: 'prod-1',
      type: 'broken',
      quantity: 3,
      notes: '3 sillas con pata quebrada reportadas en recolección (SA-1035).',
      evidenceFileKey: 'orders/ord-105/dano-sillas.jpg',
      createdBy: 'usr-emp-1',
      createdAt: isoOffsetMinutes(-35),
    },
    {
      id: 'log-2',
      tenantId: tenantA.id,
      productId: 'prod-5',
      type: 'broken',
      quantity: 2,
      notes: 'Quemaduras de vela en borde lateral (SA-1029).',
      evidenceFileKey: 'orders/ord-1029/mantel-vela.jpg',
      createdBy: 'usr-emp-2',
      createdAt: isoOffsetMinutes(-1440),
    },
    {
      id: 'log-3',
      tenantId: tenantA.id,
      productId: 'prod-2',
      type: 'repaired',
      quantity: 4,
      notes: 'Reingreso de taller tras cambio de remaches.',
      evidenceFileKey: null,
      createdBy: 'usr-admin-1',
      createdAt: isoOffsetMinutes(-2880),
    },
    {
      id: 'log-4',
      tenantId: tenantA.id,
      productId: 'prod-6',
      type: 'lost',
      quantity: 2,
      notes: 'Faltantes reportados al finalizar conteo en sitio (SA-1035).',
      evidenceFileKey: null,
      createdBy: 'usr-emp-1',
      createdAt: isoOffsetMinutes(-30),
    },
  ];

  tenants.set(tenantA.id, {
    tenant: tenantA,
    users: usersA,
    products: productsA,
    shippingZones: shippingZonesA,
    vehicles: vehiclesA,
    customers: customersA,
    orders: ordersA,
    inventoryLogs: logsA,
    idempotentOrders: new Map(),
    clientMutationIds: new Set(),
    nextFolioNumber: 1044,
  });

  // Tenant B for multi-tenant RLS verification (API_FRONTEND.md Sec. 7)
  const tenantB: ApiTenant = {
    id: 'tenant-rentaexpress',
    name: 'RentaExpress CDMX',
    slug: 'rentaexpress',
  };

  const usersB: MockUserRecord[] = [
    {
      id: 'usr-b-admin',
      tenantId: tenantB.id,
      name: 'Sofía RentaExpress',
      email: 'admin@rentaexpress.test',
      password: 'Admin123!',
      role: 'admin',
      phone: '55 5010 9000',
      isActive: true,
      tenant: tenantB,
    },
    {
      id: 'usr-b-emp',
      tenantId: tenantB.id,
      name: 'Diego Operador',
      email: 'chofer@rentaexpress.test',
      password: 'Chofer123!',
      role: 'employee',
      phone: '55 4490 1200',
      isActive: true,
      tenant: tenantB,
    },
  ];

  const productsB: ApiProduct[] = [
    {
      id: 'prod-b-1',
      tenantId: tenantB.id,
      name: 'Silla Crossback Madera',
      sku: 'RE-SIL-CB1',
      category: 'Sillas',
      description: 'Silla crossback nogal con cojín lino beige.',
      totalStock: 180,
      damagedQty: 2,
      missingQty: 0,
      dailyPrice: '55.00',
      extraDayRate: '35.00',
      bufferHours: 4,
      active: true,
    },
    {
      id: 'prod-b-2',
      tenantId: tenantB.id,
      name: 'Mesa Imperial Parota',
      sku: 'RE-MES-IP2',
      category: 'Mesas',
      description: 'Mesa imperial rectangular de madera para 12 personas.',
      totalStock: 20,
      damagedQty: 0,
      missingQty: 0,
      dailyPrice: '420.00',
      extraDayRate: '260.00',
      bufferHours: 6,
      active: true,
    },
  ];

  const zonesB: ApiShippingZone[] = [
    {
      id: 'zone-b-1',
      tenantId: tenantB.id,
      name: 'Polanco / Lomas / Roma',
      postalCodes: ['11550', '11000', '06700'],
      neighborhoods: ['Polanco', 'Lomas de Chapultepec', 'Roma Norte'],
      flatFee: '480.00',
      extraKmFee: '25.00',
      maneuverFee: '250.00',
    },
  ];

  const vehiclesB: ApiVehicle[] = [
    {
      id: 'veh-b-1',
      tenantId: tenantB.id,
      plates: 'CDMX-712',
      model: 'Mercedes Sprinter Carga',
      capacityNotes: 'Capacidad 180 sillas crossback',
      defaultDriverId: 'usr-b-emp',
      defaultDriver: {
        id: 'usr-b-emp',
        name: 'Diego Operador',
        email: 'chofer@rentaexpress.test',
        phone: '55 4490 1200',
      },
      active: true,
    },
  ];

  const customerB: ApiCustomer = {
    id: 'cust-b-1',
    tenantId: tenantB.id,
    waId: '5215520304050',
    name: 'Andrés Salgado (Tenant B)',
    phone: '55 2030 4050',
    email: 'andres@rentaexpress-client.test',
    isAnonymized: false,
  };

  tenants.set(tenantB.id, {
    tenant: tenantB,
    users: usersB,
    products: productsB,
    shippingZones: zonesB,
    vehicles: vehiclesB,
    customers: [customerB],
    orders: [
      {
        id: 'ord-b-1',
        tenantId: tenantB.id,
        customerId: customerB.id,
        folio: 'RE-2001',
        status: 'confirmed',
        eventStart: isoOffsetMinutes(10 * 60),
        eventEnd: isoOffsetMinutes(18 * 60),
        eventAddress: 'Av. Presidente Masaryk 310, Polanco',
        lat: 19.4326,
        lng: -99.1955,
        deliveryNotes: 'Recepción en patio central.',
        subtotalAmount: '3060.00',
        shippingFee: '480.00',
        maneuverFee: '0.00',
        totalAmount: '3540.00',
        balanceDue: '1770.00',
        expiresAt: null,
        createdAt: isoOffsetMinutes(-120),
        customer: customerB,
        items: [
          {
            id: 'oi-b-1',
            orderId: 'ord-b-1',
            productId: 'prod-b-1',
            quantity: 40,
            unitPrice: '55.00',
            product: productsB[0],
          },
          {
            id: 'oi-b-2',
            orderId: 'ord-b-1',
            productId: 'prod-b-2',
            quantity: 2,
            unitPrice: '420.00',
            product: productsB[1],
          },
        ],
        fulfillments: [],
        evidences: [],
      },
    ],
    inventoryLogs: [],
    idempotentOrders: new Map(),
    clientMutationIds: new Set(),
    nextFolioNumber: 2002,
  });

  return tenants;
}

const DEFAULT_SVG_PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
      <rect width="800" height="520" fill="#101112"/>
      <rect x="64" y="64" width="672" height="392" rx="18" fill="#181A1B" stroke="#303234" stroke-width="2"/>
      <text x="400" y="242" text-anchor="middle" fill="#F2F2F0" font-family="system-ui, sans-serif" font-size="24" font-weight="600">Evidencia Fotográfica (Modo Local)</text>
      <text x="400" y="282" text-anchor="middle" fill="#929497" font-family="system-ui, sans-serif" font-size="16">Archivo simulado S3 / Presigned URL</text>
    </svg>`
  );

function sanitizeUser(record: MockUserRecord): ApiUser {
  const { password: _password, ...user } = record;
  return user;
}

class MockBackendEngine {
  private tenants = createInitialTenants();
  private storageObjects = new Map<string, string>();
  private uploadTargets = new Map<string, string>();
  private refreshToUser = new Map<string, string>();

  private findUserById(userId: string): { store: TenantStore; user: MockUserRecord } | null {
    for (const store of this.tenants.values()) {
      const found = store.users.find((u) => u.id === userId);
      if (found) return { store, user: found };
    }
    return null;
  }

  private findUserByEmail(email: string): { store: TenantStore; user: MockUserRecord } | null {
    const normalized = email.trim().toLowerCase();
    // Friendly alias for previous demo email addresses
    const resolvedEmail =
      normalized === 'admin@sillitasapp.mx'
        ? 'admin@laestrella.test'
        : normalized === 'miguel@sillitasapp.mx'
          ? 'chofer@laestrella.test'
          : normalized === 'jorge@sillitasapp.mx'
            ? 'jorge@laestrella.test'
            : normalized;

    for (const store of this.tenants.values()) {
      const found = store.users.find((u) => u.email.toLowerCase() === resolvedEmail);
      if (found) return { store, user: found };
    }
    return null;
  }

  private authenticate(token: string | null): { store: TenantStore; user: ApiUser } {
    if (!token || !token.startsWith('mock-at-')) {
      throw new ApiClientError(401, 'UNAUTHORIZED', 'Sesión requerida o token ausente.');
    }
    const parts = token.split(':');
    const userId = parts[1];
    if (!userId) {
      throw new ApiClientError(401, 'INVALID_TOKEN', 'Token inválido.');
    }
    const match = this.findUserById(userId);
    if (!match) {
      throw new ApiClientError(401, 'INVALID_TOKEN', 'Usuario no encontrado para el token.');
    }
    return { store: match.store, user: sanitizeUser(match.user) };
  }

  private requireAdmin(user: ApiUser): void {
    if (user.role !== 'admin' && user.role !== 'superadmin') {
      throw new ApiClientError(403, 'FORBIDDEN', 'Solo administradores pueden realizar esta acción.');
    }
  }

  private issueTokens(user: MockUserRecord): AuthResponse {
    const cleanUser = sanitizeUser(user);
    const accessToken = `mock-at-:${user.id}:${Date.now()}`;
    const refreshToken = `mock-rt-:${user.id}:${Date.now()}`;
    this.refreshToUser.set(refreshToken, user.id);
    return { accessToken, refreshToken, user: cleanUser };
  }

  private buildQuote(store: TenantStore, body: QuoteRequest): QuoteResponse {
    if (!body.items || body.items.length === 0) {
      throw new ApiClientError(400, 'EMPTY_ITEMS', 'Debes incluir al menos un artículo en la cotización.');
    }
    const startMs = Date.parse(body.eventStart);
    const endMs = Date.parse(body.eventEnd);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
      throw new ApiClientError(400, 'INVALID_DATE_RANGE', 'La fecha de fin debe ser posterior a la fecha de inicio.');
    }

    const daysBilled = Math.max(1, Math.ceil((endMs - startMs) / (24 * 60 * 60 * 1000)));
    let maxBufferHours = 4;
    for (const reqItem of body.items) {
      const prod = store.products.find((p) => p.id === reqItem.productId);
      if (prod && prod.bufferHours > maxBufferHours) {
        maxBufferHours = prod.bufferHours;
      }
    }

    const blockedFrom = new Date(startMs - maxBufferHours * 3600_000).toISOString();
    const blockedUntil = new Date(endMs + maxBufferHours * 3600_000).toISOString();
    const reqBlockStart = Date.parse(blockedFrom);
    const reqBlockEnd = Date.parse(blockedUntil);

    const shortages: QuoteResponse['shortages'] = [];
    const itemsBreakdown: QuoteResponse['items'] = [];
    let subtotal = 0;

    for (const reqItem of body.items) {
      const prod = store.products.find((p) => p.id === reqItem.productId);
      if (!prod) {
        throw new ApiClientError(404, 'PRODUCT_NOT_FOUND', `Artículo no encontrado (${reqItem.productId}).`);
      }
      if (!Number.isFinite(reqItem.quantity) || reqItem.quantity <= 0) {
        throw new ApiClientError(400, 'VALIDATION_ERROR', `Cantidad inválida para ${prod.name}.`);
      }

      const physicalAvailable = Math.max(0, prod.totalStock - prod.damagedQty - prod.missingQty);
      let committedInWindow = 0;
      for (const order of store.orders) {
        if (order.status === 'cancelled' || order.status === 'expired' || order.status === 'closed') {
          continue;
        }
        const oStart = Date.parse(order.eventStart) - prod.bufferHours * 3600_000;
        const oEnd = Date.parse(order.eventEnd) + prod.bufferHours * 3600_000;
        const overlaps = oStart < reqBlockEnd && oEnd > reqBlockStart;
        if (overlaps) {
          const line = order.items.find((i) => i.productId === prod.id);
          if (line) committedInWindow += line.quantity;
        }
      }

      const availableQty = Math.max(0, physicalAvailable - committedInWindow);
      const baseDaily = toMoneyNumber(prod.dailyPrice);
      const extraDaily = prod.extraDayRate !== null && prod.extraDayRate !== undefined
        ? toMoneyNumber(prod.extraDayRate)
        : baseDaily;
      const effectivePriceForWindow =
        daysBilled <= 1 ? baseDaily : baseDaily + (daysBilled - 1) * extraDaily;
      const lineTotal = reqItem.quantity * effectivePriceForWindow;
      subtotal += lineTotal;

      itemsBreakdown.push({
        productId: prod.id,
        productName: prod.name,
        requestedQty: reqItem.quantity,
        availableQty,
        unitPrice: baseDaily,
        lineTotal,
      });

      if (reqItem.quantity > availableQty) {
        shortages.push({
          productId: prod.id,
          productName: prod.name,
          requested: reqItem.quantity,
          available: availableQty,
        });
      }
    }

    const postal = body.postalCode?.trim();
    const hood = body.neighborhood?.trim().toLowerCase();
    const zone =
      store.shippingZones.find(
        (z) =>
          (postal && z.postalCodes.includes(postal)) ||
          (hood && z.neighborhoods.some((n) => n.toLowerCase().includes(hood)))
      ) ?? store.shippingZones[0];

    const flatFee = zone ? toMoneyNumber(zone.flatFee) : 250;
    const extraKmFee = zone ? toMoneyNumber(zone.extraKmFee) : 18;
    const zoneManeuver = zone ? toMoneyNumber(zone.maneuverFee) : 150;
    const shippingFee = flatFee + Math.max(0, body.extraKm ?? 0) * extraKmFee;
    const maneuverFee =
      (body.hasComplexManeuver ? zoneManeuver : 0) + (body.nightDelivery ? 250 : 0);

    return {
      quoteId: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      allAvailable: shortages.length === 0,
      daysBilled,
      blockedFrom,
      blockedUntil,
      zoneName: zone?.name ?? 'Zona General',
      subtotalAmount: subtotal,
      shippingFee,
      maneuverFee,
      totalAmount: subtotal + shippingFee + maneuverFee,
      items: itemsBreakdown,
      shortages: shortages.length > 0 ? shortages : undefined,
    };
  }

  async uploadMockPresigned(uploadUrl: string, localUri: string): Promise<void> {
    const fileKey = this.uploadTargets.get(uploadUrl) ?? uploadUrl.replace('mock://presigned/', '');
    this.storageObjects.set(fileKey, localUri);
  }

  async request<T>(
    method: string,
    pathWithQuery: string,
    body: unknown,
    accessToken: string | null
  ): Promise<T> {
    const [rawPath, queryString] = pathWithQuery.split('?');
    const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    const query = new URLSearchParams(queryString ?? '');

    if (method === 'GET' && path === '/health') {
      const resp: HealthResponse = {
        status: 'ok',
        service: 'sillitas-backend',
        env: 'local-simulator',
        modes: { storage: 'mock-presigned', database: 'in-memory-mock' },
        timestamp: new Date().toISOString(),
      };
      return resp as T;
    }

    if (method === 'POST' && path === '/api/v1/auth/login') {
      const { phone, password } = (body ?? {}) as LoginRequest;
      if (!phone || !password) {
        throw new ApiClientError(400, 'VALIDATION_ERROR', 'Teléfono y contraseña requeridos.');
      }
      const digits = phone.replace(/\D/g, '');
      let match: { store: TenantStore; user: MockUserRecord } | null = null;
      for (const store of this.tenants.values()) {
        const found = store.users.find(
          (u) => (u.phone ?? '').replace(/\D/g, '').endsWith(digits.slice(-10))
        );
        if (found) {
          match = { store, user: found };
          break;
        }
      }
      if (!match || match.user.password !== password) {
        throw new ApiClientError(401, 'INVALID_CREDENTIALS', 'Credenciales incorrectas.');
      }
      return this.issueTokens(match.user) as T;
    }

    if (method === 'POST' && path === '/api/v1/auth/refresh') {
      const { refreshToken } = (body ?? {}) as { refreshToken?: string };
      const userId = refreshToken ? this.refreshToUser.get(refreshToken) : null;
      const match = userId ? this.findUserById(userId) : null;
      if (!match) {
        throw new ApiClientError(401, 'INVALID_TOKEN', 'Refresh token inválido o expirado.');
      }
      const tokens = this.issueTokens(match.user);
      const resp: RefreshResponse = {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      };
      return resp as T;
    }

    // All remaining routes require authentication
    const { store, user } = this.authenticate(accessToken);

    if (method === 'GET' && path === '/api/v1/auth/me') {
      return user as T;
    }

    if (method === 'PATCH' && path === '/api/v1/auth/fcm-token') {
      const { fcmToken } = (body ?? {}) as { fcmToken?: string };
      const target = store.users.find((u) => u.id === user.id);
      if (target) {
        target.fcmToken = fcmToken ?? null;
      }
      return { ok: true } as T;
    }

    if (method === 'GET' && path === '/api/v1/users') {
      this.requireAdmin(user);
      const roleFilter = query.get('role') as UserRole | null;
      const list = store.users
        .filter((u) => (!roleFilter ? true : u.role === roleFilter))
        .map(sanitizeUser);
      return list as T;
    }

    // Catalog: Products
    if (method === 'GET' && path === '/api/v1/catalog/products') {
      const category = query.get('category')?.trim().toLowerCase();
      const search = query.get('search')?.trim().toLowerCase();
      const includeInactive = query.get('includeInactive') === 'true';

      const result = store.products.filter((p) => {
        if (!includeInactive && !p.active) return false;
        if (category && category !== 'todos' && p.category.toLowerCase() !== category) return false;
        if (search) {
          const hay = `${p.name} ${p.sku ?? ''} ${p.category} ${p.description ?? ''}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });
      return result as T;
    }

    if (method === 'POST' && path === '/api/v1/catalog/products') {
      this.requireAdmin(user);
      const input = (body ?? {}) as CreateProductRequest;
      if (!input.name?.trim() || !input.category?.trim()) {
        throw new ApiClientError(400, 'VALIDATION_ERROR', 'Nombre y categoría son obligatorios.');
      }
      const created: ApiProduct = {
        id: `prod-${Date.now()}`,
        tenantId: store.tenant.id,
        name: input.name.trim(),
        sku: input.sku?.trim() || null,
        category: input.category.trim(),
        description: input.description?.trim() || null,
        totalStock: Math.max(0, Math.floor(input.totalStock ?? 0)),
        damagedQty: 0,
        missingQty: 0,
        dailyPrice: toDecimalString(input.dailyPrice ?? 0),
        extraDayRate:
          input.extraDayRate !== undefined ? toDecimalString(input.extraDayRate) : null,
        bufferHours: Math.max(0, Math.floor(input.bufferHours ?? 4)),
        active: input.active ?? true,
        createdAt: new Date().toISOString(),
      };
      store.products.unshift(created);
      return created as T;
    }

    const productPatchMatch = path.match(/^\/api\/v1\/catalog\/products\/([^/]+)$/);
    if (method === 'PATCH' && productPatchMatch) {
      this.requireAdmin(user);
      const productId = productPatchMatch[1];
      const idx = store.products.findIndex((p) => p.id === productId);
      if (idx < 0) {
        throw new ApiClientError(404, 'PRODUCT_NOT_FOUND', 'Producto no encontrado.');
      }
      const patch = (body ?? {}) as UpdateProductRequest;
      const existing = store.products[idx];
      const updated: ApiProduct = {
        ...existing,
        name: patch.name !== undefined ? patch.name.trim() : existing.name,
        sku: patch.sku !== undefined ? patch.sku : existing.sku,
        category: patch.category !== undefined ? patch.category.trim() : existing.category,
        description: patch.description !== undefined ? patch.description : existing.description,
        totalStock:
          patch.totalStock !== undefined ? Math.max(0, Math.floor(patch.totalStock)) : existing.totalStock,
        dailyPrice:
          patch.dailyPrice !== undefined ? toDecimalString(patch.dailyPrice) : existing.dailyPrice,
        extraDayRate:
          patch.extraDayRate !== undefined
            ? patch.extraDayRate === null
              ? null
              : toDecimalString(patch.extraDayRate)
            : existing.extraDayRate,
        bufferHours:
          patch.bufferHours !== undefined
            ? Math.max(0, Math.floor(patch.bufferHours))
            : existing.bufferHours,
        active: patch.active !== undefined ? patch.active : existing.active,
        updatedAt: new Date().toISOString(),
      };
      store.products[idx] = updated;
      // Sync embedded product snapshots in orders
      for (const order of store.orders) {
        for (const item of order.items) {
          if (item.productId === updated.id) {
            item.product = updated;
          }
        }
      }
      return updated as T;
    }

    // Catalog: Shipping Zones
    if (method === 'GET' && path === '/api/v1/catalog/shipping-zones') {
      return [...store.shippingZones] as T;
    }

    if (method === 'POST' && path === '/api/v1/catalog/shipping-zones') {
      this.requireAdmin(user);
      const input = (body ?? {}) as CreateShippingZoneRequest;
      if (!input.name?.trim()) {
        throw new ApiClientError(400, 'VALIDATION_ERROR', 'El nombre de la zona es obligatorio.');
      }
      const created: ApiShippingZone = {
        id: `zone-${Date.now()}`,
        tenantId: store.tenant.id,
        name: input.name.trim(),
        postalCodes: input.postalCodes ?? [],
        neighborhoods: input.neighborhoods ?? [],
        flatFee: toDecimalString(input.flatFee ?? 0),
        extraKmFee: toDecimalString(input.extraKmFee ?? 0),
        maneuverFee: toDecimalString(input.maneuverFee ?? 0),
        createdAt: new Date().toISOString(),
      };
      store.shippingZones.unshift(created);
      return created as T;
    }

    // Catalog: Vehicles
    if (method === 'GET' && path === '/api/v1/catalog/vehicles') {
      return [...store.vehicles] as T;
    }

    if (method === 'POST' && path === '/api/v1/catalog/vehicles') {
      this.requireAdmin(user);
      const input = (body ?? {}) as CreateVehicleRequest;
      if (!input.plates?.trim() || !input.model?.trim()) {
        throw new ApiClientError(400, 'VALIDATION_ERROR', 'Placas y modelo son obligatorios.');
      }
      const driver = input.defaultDriverId
        ? store.users.find((u) => u.id === input.defaultDriverId)
        : undefined;
      const created: ApiVehicle = {
        id: `veh-${Date.now()}`,
        tenantId: store.tenant.id,
        plates: input.plates.trim().toUpperCase(),
        model: input.model.trim(),
        capacityNotes: input.capacityNotes?.trim() || null,
        defaultDriverId: driver ? driver.id : null,
        defaultDriver: driver
          ? { id: driver.id, name: driver.name, email: driver.email, phone: driver.phone }
          : null,
        active: true,
        createdAt: new Date().toISOString(),
      };
      store.vehicles.unshift(created);
      return created as T;
    }

    // Inventory adjust
    if (method === 'POST' && path === '/api/v1/inventory/adjust') {
      const input = (body ?? {}) as InventoryAdjustRequest;
      if (!input.productId || !Number.isFinite(input.quantity) || input.quantity <= 0) {
        throw new ApiClientError(400, 'VALIDATION_ERROR', 'Producto y cantidad mayor a 0 son requeridos.');
      }
      const idx = store.products.findIndex((p) => p.id === input.productId);
      if (idx < 0) {
        throw new ApiClientError(404, 'PRODUCT_NOT_FOUND', 'Producto no encontrado.');
      }
      const prod = { ...store.products[idx] };
      const qty = Math.floor(input.quantity);

      if (input.type === 'broken') {
        prod.damagedQty += qty;
      } else if (input.type === 'lost') {
        prod.missingQty += qty;
      } else if (input.type === 'restocked') {
        prod.totalStock += qty;
      } else if (input.type === 'repaired') {
        prod.damagedQty = Math.max(0, prod.damagedQty - qty);
      } else {
        throw new ApiClientError(400, 'VALIDATION_ERROR', 'Tipo de ajuste de inventario no válido.');
      }

      prod.updatedAt = new Date().toISOString();
      store.products[idx] = prod;

      const log: ApiInventoryLog = {
        id: `log-${Date.now()}`,
        tenantId: store.tenant.id,
        productId: prod.id,
        type: input.type,
        quantity: qty,
        notes: input.notes ?? null,
        evidenceFileKey: input.evidenceFileKey ?? null,
        createdBy: user.id,
        createdAt: new Date().toISOString(),
      };
      store.inventoryLogs.unshift(log);
      const response: InventoryAdjustResponse = { product: prod, log };
      return response as T;
    }

    // Orders: List & Detail
    if (method === 'GET' && path === '/api/v1/orders') {
      const statusFilter = query.get('status') as OrderStatus | null;
      const assignedToMe = query.get('assignedToMe') === 'true' || user.role === 'employee';
      const list = store.orders.filter((o) => {
        if (statusFilter && o.status !== statusFilter) return false;
        if (assignedToMe) {
          return (o.fulfillments ?? []).some((f) => f.employeeId === user.id);
        }
        return true;
      });
      return list as T;
    }

    const orderGetMatch = path.match(/^\/api\/v1\/orders\/([^/]+)$/);
    if (method === 'GET' && orderGetMatch) {
      const order = store.orders.find((o) => o.id === orderGetMatch[1]);
      if (!order) {
        throw new ApiClientError(404, 'ORDER_NOT_FOUND', 'Pedido no encontrado.');
      }
      return order as T;
    }

    if (method === 'POST' && path === '/api/v1/orders/quote') {
      return this.buildQuote(store, (body ?? {}) as QuoteRequest) as T;
    }

    if (method === 'POST' && path === '/api/v1/orders/pre-reserve') {
      const input = (body ?? {}) as PreReserveRequest;
      if (!input.idempotencyKey?.trim()) {
        throw new ApiClientError(400, 'VALIDATION_ERROR', 'idempotencyKey es obligatorio.');
      }
      const existingId = store.idempotentOrders.get(input.idempotencyKey);
      if (existingId) {
        const existingOrder = store.orders.find((o) => o.id === existingId);
        if (existingOrder) return existingOrder as T;
      }

      if (!input.customerName?.trim() || !input.eventAddress?.trim()) {
        throw new ApiClientError(400, 'VALIDATION_ERROR', 'Nombre del cliente y dirección del evento son obligatorios.');
      }

      const quote = this.buildQuote(store, {
        items: input.items,
        eventStart: input.eventStart,
        eventEnd: input.eventEnd,
        postalCode: input.postalCode,
        neighborhood: input.neighborhood,
        extraKm: input.extraKm,
        hasComplexManeuver: input.hasComplexManeuver,
        nightDelivery: input.nightDelivery,
      });

      if (!quote.allAvailable) {
        throw new ApiClientError(
          409,
          'INSUFFICIENT_STOCK',
          'Stock insuficiente para las fechas solicitadas.',
          quote.shortages
        );
      }

      const normalizedWa = input.waId.trim() || `52133${Math.floor(10000000 + Math.random() * 89999999)}`;
      const trimmedName = input.customerName.trim();
      let customer = store.customers.find(
        (c) =>
          !c.isAnonymized &&
          c.waId === normalizedWa &&
          c.name.toLowerCase() === trimmedName.toLowerCase()
      );
      if (!customer) {
        customer = {
          id: `cust-${Date.now()}`,
          tenantId: store.tenant.id,
          waId: normalizedWa,
          name: trimmedName,
          phone: normalizedWa.replace(/^521/, ''),
          email: null,
          isAnonymized: false,
          createdAt: new Date().toISOString(),
        };
        store.customers.unshift(customer);
      }

      const orderId = `ord-${Date.now()}`;
      const folio = `${store.tenant.slug === 'rentaexpress' ? 'RE' : 'SA'}-${store.nextFolioNumber++}`;

      const created: ApiOrder = {
        id: orderId,
        tenantId: store.tenant.id,
        customerId: customer.id,
        folio,
        status: 'pre_reserved',
        eventStart: input.eventStart,
        eventEnd: input.eventEnd,
        eventAddress: input.eventAddress.trim(),
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        deliveryNotes: input.deliveryNotes?.trim() || null,
        subtotalAmount: toDecimalString(quote.subtotalAmount),
        shippingFee: toDecimalString(quote.shippingFee),
        maneuverFee: toDecimalString(quote.maneuverFee),
        totalAmount: toDecimalString(quote.totalAmount),
        balanceDue: toDecimalString(quote.totalAmount),
        expiresAt: isoOffsetMinutes(180),
        customer,
        items: quote.items.map((item, idx) => ({
          id: `oi-${Date.now()}-${idx}`,
          orderId,
          productId: item.productId,
          quantity: item.requestedQty,
          unitPrice: toDecimalString(item.unitPrice),
          product: store.products.find((p) => p.id === item.productId) ?? null,
        })),
        fulfillments: [],
        evidences: [],
        createdAt: new Date().toISOString(),
      };

      store.orders.unshift(created);
      store.idempotentOrders.set(input.idempotencyKey, created.id);
      return created as T;
    }

    const confirmMatch = path.match(/^\/api\/v1\/orders\/([^/]+)\/confirm$/);
    if (method === 'POST' && confirmMatch) {
      this.requireAdmin(user);
      const order = store.orders.find((o) => o.id === confirmMatch[1]);
      if (!order) {
        throw new ApiClientError(404, 'ORDER_NOT_FOUND', 'Pedido no encontrado.');
      }
      if (order.status === 'expired' || (order.expiresAt && Date.parse(order.expiresAt) < Date.now())) {
        order.status = 'expired';
        throw new ApiClientError(409, 'ORDER_EXPIRED', 'La pre-reserva ha expirado y no puede confirmarse.');
      }
      if (!canTransitionOrderStatus(order.status, 'confirmed')) {
        throw new ApiClientError(
          409,
          'INVALID_TRANSITION',
          `No se puede confirmar un pedido en estado ${order.status}.`
        );
      }
      order.status = 'confirmed';
      order.expiresAt = null;
      const total = toMoneyNumber(order.totalAmount);
      order.balanceDue = toDecimalString(total * 0.5);
      order.updatedAt = new Date().toISOString();
      return order as T;
    }

    const assignMatch = path.match(/^\/api\/v1\/orders\/([^/]+)\/assign$/);
    if (method === 'POST' && assignMatch) {
      this.requireAdmin(user);
      const order = store.orders.find((o) => o.id === assignMatch[1]);
      if (!order) {
        throw new ApiClientError(404, 'ORDER_NOT_FOUND', 'Pedido no encontrado.');
      }
      if (!canTransitionOrderStatus(order.status, 'assigned') && order.status !== 'assigned') {
        throw new ApiClientError(
          409,
          'INVALID_TRANSITION',
          `Solo pedidos confirmados pueden asignarse (actual: ${order.status}).`
        );
      }
      const input = (body ?? {}) as AssignOrderRequest;
      if (!input.employeeId || !input.vehicleId || !input.scheduledAt) {
        throw new ApiClientError(
          400,
          'VALIDATION_ERROR',
          'Chofer, vehículo y fecha/hora programada son obligatorios.'
        );
      }
      const emp = store.users.find((u) => u.id === input.employeeId);
      const veh = store.vehicles.find((v) => v.id === input.vehicleId);
      const fulfillment: ApiFulfillment = {
        id: `ful-${Date.now()}`,
        orderId: order.id,
        employeeId: input.employeeId,
        vehicleId: input.vehicleId,
        type: input.type ?? 'delivery',
        scheduledAt: input.scheduledAt,
        checklistStatus: 'pending',
        checklistData: {
          loadedItems: Object.fromEntries(order.items.map((i) => [i.productId, false])),
        },
        employee: emp
          ? { id: emp.id, name: emp.name, email: emp.email, phone: emp.phone }
          : null,
        vehicle: veh ? { id: veh.id, plates: veh.plates, model: veh.model } : null,
      };
      order.status = 'assigned';
      order.fulfillments = [fulfillment, ...(order.fulfillments ?? [])];
      order.updatedAt = new Date().toISOString();
      return order as T;
    }

    const statusMatch = path.match(/^\/api\/v1\/orders\/([^/]+)\/status$/);
    if (method === 'POST' && statusMatch) {
      const order = store.orders.find((o) => o.id === statusMatch[1]);
      if (!order) {
        throw new ApiClientError(404, 'ORDER_NOT_FOUND', 'Pedido no encontrado.');
      }
      const input = (body ?? {}) as UpdateOrderStatusRequest;
      if (!input.status) {
        throw new ApiClientError(400, 'INVALID_STATUS', 'Debes especificar el nuevo estado.');
      }
      if (input.clientMutationId && store.clientMutationIds.has(input.clientMutationId)) {
        // Idempotent replay per API_FRONTEND.md Sec. 4.3 & 6
        return order as T;
      }
      if (input.status === 'cancelled' && user.role === 'employee') {
        throw new ApiClientError(403, 'FORBIDDEN', 'Solo administradores pueden cancelar pedidos.');
      }
      if (!canTransitionOrderStatus(order.status, input.status)) {
        throw new ApiClientError(
          409,
          'INVALID_TRANSITION',
          `Transición inválida de "${order.status}" a "${input.status}".`
        );
      }

      const now = new Date().toISOString();
      order.status = input.status;
      order.updatedAt = now;

      const list = order.fulfillments ?? [];
      if (input.status === 'in_pickup') {
        let pickup = list.find((f) => f.type === 'pickup');
        const delivery = list.find((f) => f.type === 'delivery');
        if (!pickup) {
          pickup = {
            id: `ful-${Date.now()}`,
            orderId: order.id,
            employeeId: delivery?.employeeId ?? user.id,
            vehicleId: delivery?.vehicleId ?? store.vehicles[0]?.id ?? null,
            type: 'pickup',
            scheduledAt: order.eventEnd,
            startedAt: now,
            checklistStatus: input.checklistStatus ?? 'in_progress',
            checklistData: input.checklistData ?? null,
            employee: delivery?.employee ?? {
              id: user.id,
              name: user.name,
              email: user.email,
              phone: user.phone,
            },
            vehicle: delivery?.vehicle ?? null,
          };
          order.fulfillments = [pickup, ...list];
        } else {
          pickup.startedAt = pickup.startedAt ?? now;
          pickup.checklistStatus = input.checklistStatus ?? pickup.checklistStatus;
          if (input.checklistData) pickup.checklistData = input.checklistData;
        }
      } else if (list.length > 0) {
        const current = list[0];
        if (input.status === 'loading') {
          current.startedAt = current.startedAt ?? now;
          current.checklistStatus = 'in_progress';
        } else if (input.status === 'in_route') {
          current.checklistStatus = 'completed';
        } else if (input.status === 'delivered') {
          current.completedAt = now;
          current.checklistStatus = 'completed';
        }
        if (input.checklistStatus) current.checklistStatus = input.checklistStatus;
        if (input.checklistData) {
          current.checklistData = { ...(current.checklistData ?? {}), ...input.checklistData };
        }
      }

      if (input.clientMutationId) {
        store.clientMutationIds.add(input.clientMutationId);
      }
      return order as T;
    }

    const closeMatch = path.match(/^\/api\/v1\/orders\/([^/]+)\/close$/);
    if (method === 'POST' && closeMatch) {
      this.requireAdmin(user);
      const order = store.orders.find((o) => o.id === closeMatch[1]);
      if (!order) {
        throw new ApiClientError(404, 'ORDER_NOT_FOUND', 'Pedido no encontrado.');
      }
      if (!canTransitionOrderStatus(order.status, 'closed')) {
        throw new ApiClientError(
          409,
          'INVALID_TRANSITION',
          `El pedido debe estar en recolección (in_pickup) para cerrarse (actual: ${order.status}).`
        );
      }
      const input = (body ?? {}) as CloseOrderRequest;
      for (const damage of input.damages ?? []) {
        const prod = store.products.find((p) => p.id === damage.productId);
        if (!prod) continue;
        const qty = Math.max(0, Math.floor(damage.quantity));
        if (qty <= 0) continue;
        if (damage.type === 'broken') {
          prod.damagedQty += qty;
        } else {
          prod.missingQty += qty;
        }
        store.inventoryLogs.unshift({
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          tenantId: store.tenant.id,
          productId: prod.id,
          type: damage.type,
          quantity: qty,
          notes: damage.notes ?? `Registrado al cierre de ${order.folio}`,
          evidenceFileKey: damage.evidenceFileKey ?? null,
          createdBy: user.id,
          createdAt: new Date().toISOString(),
        });
      }
      order.status = 'closed';
      order.balanceDue = '0.00';
      order.updatedAt = new Date().toISOString();
      for (const f of order.fulfillments ?? []) {
        if (f.type === 'pickup') {
          f.checklistStatus = 'completed';
          f.completedAt = f.completedAt ?? new Date().toISOString();
        }
      }
      return order as T;
    }

    const evidenceMatch = path.match(/^\/api\/v1\/orders\/([^/]+)\/evidences$/);
    if (method === 'POST' && evidenceMatch) {
      const order = store.orders.find((o) => o.id === evidenceMatch[1]);
      if (!order) {
        throw new ApiClientError(404, 'ORDER_NOT_FOUND', 'Pedido no encontrado.');
      }
      const input = (body ?? {}) as CreateEvidenceRequest;
      if (!input.fileKey || !input.evidenceType) {
        throw new ApiClientError(400, 'VALIDATION_ERROR', 'fileKey y evidenceType son requeridos.');
      }
      const created: ApiOrderEvidence = {
        id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        orderId: order.id,
        fulfillmentId: input.fulfillmentId ?? null,
        fileKey: input.fileKey,
        evidenceType: input.evidenceType,
        uploadedBy: user.id,
        metadata: input.metadata ?? null,
        capturedAt: input.capturedAt ?? new Date().toISOString(),
      };
      order.evidences = [created, ...(order.evidences ?? [])];
      return created as T;
    }

    const anonymizeMatch = path.match(/^\/api\/v1\/customers\/([^/]+)\/anonymize$/);
    if (method === 'POST' && anonymizeMatch) {
      this.requireAdmin(user);
      const cust = store.customers.find((c) => c.id === anonymizeMatch[1]);
      if (!cust) {
        throw new ApiClientError(404, 'CUSTOMER_NOT_FOUND', 'Cliente no encontrado.');
      }
      cust.isAnonymized = true;
      cust.name = `Cliente Anonimizado (ARCO #${cust.id.slice(-4)})`;
      cust.phone = null;
      cust.email = null;
      cust.waId = null;

      for (const order of store.orders) {
        if (order.customerId === cust.id) {
          order.customer = { ...cust };
        }
      }
      return cust as T;
    }

    if (method === 'POST' && path === '/api/v1/storage/upload-url') {
      const { mimeType } = (body ?? {}) as { mimeType?: SupportedImageMimeType };
      if (!mimeType || !SUPPORTED_IMAGE_MIME_TYPES.includes(mimeType)) {
        throw new ApiClientError(
          400,
          'INVALID_MIME_TYPE',
          'Solo se admiten imágenes JPEG, PNG o WEBP.'
        );
      }
      const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
      const fileKey = `tenants/${store.tenant.slug}/evidences/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`;
      const uploadUrl = `mock://presigned/${fileKey}`;
      this.uploadTargets.set(uploadUrl, fileKey);
      const resp: UploadUrlResponse = {
        fileKey,
        uploadUrl,
        expiresInSeconds: 900,
      };
      return resp as T;
    }

    if (method === 'GET' && path === '/api/v1/storage/download-url') {
      const fileKey = query.get('fileKey') ?? '';
      if (!fileKey) {
        throw new ApiClientError(400, 'VALIDATION_ERROR', 'fileKey requerido.');
      }
      const saved = this.storageObjects.get(fileKey);
      const resp: DownloadUrlResponse = {
        downloadUrl: saved ?? DEFAULT_SVG_PLACEHOLDER,
        expiresInSeconds: 1800,
      };
      return resp as T;
    }

    throw new ApiClientError(404, 'VALIDATION_ERROR', `Endpoint simulado no implementado: ${method} ${path}`);
  }

  // Helper to expose mock inventory logs cleanly when running in local simulation
  getInventoryLogs(accessToken: string | null): ApiInventoryLog[] {
    try {
      const { store } = this.authenticate(accessToken);
      return [...store.inventoryLogs];
    } catch {
      return [];
    }
  }
}

export const mockBackend = new MockBackendEngine();
export type { ChecklistStatus };
