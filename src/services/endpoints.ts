import { apiClient } from './apiClient';
import {
  ApiCustomer,
  ApiOrder,
  ApiOrderEvidence,
  ApiProduct,
  ApiShippingZone,
  ApiUser,
  ApiVehicle,
  AssignOrderRequest,
  AuthResponse,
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
} from '../types/api';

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
  login(body: LoginRequest): Promise<AuthResponse> {
    return apiClient.request<AuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body,
      auth: false,
      skipRefresh: true,
    });
  },

  refresh(refreshToken: string): Promise<RefreshResponse> {
    return apiClient.request<RefreshResponse>('/api/v1/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
      skipRefresh: true,
    });
  },

  me(): Promise<ApiUser> {
    return apiClient.request<ApiUser>('/api/v1/auth/me', {
      method: 'GET',
    });
  },

  updateFcmToken(fcmToken: string): Promise<{ ok: boolean }> {
    return apiClient.request<{ ok: boolean }>('/api/v1/auth/fcm-token', {
      method: 'PATCH',
      body: { fcmToken },
    });
  },
};

export const usersApi = {
  list(role?: UserRole): Promise<ApiUser[]> {
    const query = role ? `?role=${encodeURIComponent(role)}` : '';
    return apiClient.request<ApiUser[]>(`/api/v1/users${query}`, { method: 'GET' });
  },
};

export const catalogApi = {
  listProducts(params?: {
    category?: string;
    search?: string;
    includeInactive?: boolean;
  }): Promise<ApiProduct[]> {
    const sp = new URLSearchParams();
    if (params?.category) sp.set('category', params.category);
    if (params?.search) sp.set('search', params.search);
    if (params?.includeInactive) sp.set('includeInactive', 'true');
    const qs = sp.toString();
    return apiClient.request<ApiProduct[]>(
      `/api/v1/catalog/products${qs ? `?${qs}` : ''}`,
      { method: 'GET' }
    );
  },

  createProduct(body: CreateProductRequest): Promise<ApiProduct> {
    return apiClient.request<ApiProduct>('/api/v1/catalog/products', {
      method: 'POST',
      body,
    });
  },

  updateProduct(id: string, body: UpdateProductRequest): Promise<ApiProduct> {
    return apiClient.request<ApiProduct>(`/api/v1/catalog/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body,
    });
  },

  listShippingZones(): Promise<ApiShippingZone[]> {
    return apiClient.request<ApiShippingZone[]>('/api/v1/catalog/shipping-zones', {
      method: 'GET',
    });
  },

  createShippingZone(body: CreateShippingZoneRequest): Promise<ApiShippingZone> {
    return apiClient.request<ApiShippingZone>('/api/v1/catalog/shipping-zones', {
      method: 'POST',
      body,
    });
  },

  listVehicles(): Promise<ApiVehicle[]> {
    return apiClient.request<ApiVehicle[]>('/api/v1/catalog/vehicles', {
      method: 'GET',
    });
  },

  createVehicle(body: CreateVehicleRequest): Promise<ApiVehicle> {
    return apiClient.request<ApiVehicle>('/api/v1/catalog/vehicles', {
      method: 'POST',
      body,
    });
  },
};

export const inventoryApi = {
  adjust(body: InventoryAdjustRequest): Promise<InventoryAdjustResponse> {
    return apiClient.request<InventoryAdjustResponse>('/api/v1/inventory/adjust', {
      method: 'POST',
      body,
    });
  },
};

export const ordersApi = {
  list(status?: OrderStatus): Promise<ApiOrder[]> {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return apiClient.request<ApiOrder[]>(`/api/v1/orders${query}`, { method: 'GET' });
  },

  getById(id: string): Promise<ApiOrder> {
    return apiClient.request<ApiOrder>(`/api/v1/orders/${encodeURIComponent(id)}`, {
      method: 'GET',
    });
  },

  quote(body: QuoteRequest): Promise<QuoteResponse> {
    return apiClient.request<QuoteResponse>('/api/v1/orders/quote', {
      method: 'POST',
      body,
    });
  },

  preReserve(body: PreReserveRequest): Promise<ApiOrder> {
    return apiClient.request<ApiOrder>('/api/v1/orders/pre-reserve', {
      method: 'POST',
      body,
    });
  },

  confirm(id: string): Promise<ApiOrder> {
    return apiClient.request<ApiOrder>(`/api/v1/orders/${encodeURIComponent(id)}/confirm`, {
      method: 'POST',
      body: {},
    });
  },

  assign(id: string, body: AssignOrderRequest): Promise<ApiOrder> {
    return apiClient.request<ApiOrder>(`/api/v1/orders/${encodeURIComponent(id)}/assign`, {
      method: 'POST',
      body,
    });
  },

  updateStatus(id: string, body: UpdateOrderStatusRequest): Promise<ApiOrder> {
    return apiClient.request<ApiOrder>(`/api/v1/orders/${encodeURIComponent(id)}/status`, {
      method: 'POST',
      body,
    });
  },

  close(id: string, body: CloseOrderRequest): Promise<ApiOrder> {
    return apiClient.request<ApiOrder>(`/api/v1/orders/${encodeURIComponent(id)}/close`, {
      method: 'POST',
      body,
    });
  },

  addEvidence(id: string, body: CreateEvidenceRequest): Promise<ApiOrderEvidence> {
    return apiClient.request<ApiOrderEvidence>(
      `/api/v1/orders/${encodeURIComponent(id)}/evidences`,
      {
        method: 'POST',
        body,
      }
    );
  },
};

export const customersApi = {
  anonymize(id: string): Promise<ApiCustomer> {
    return apiClient.request<ApiCustomer>(
      `/api/v1/customers/${encodeURIComponent(id)}/anonymize`,
      {
        method: 'POST',
        body: {},
      }
    );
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
