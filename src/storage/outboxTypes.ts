import type {
  ApiUser,
  ChecklistStatus,
  EvidenceType,
  OrderStatus,
  SupportedImageMimeType,
} from '../types/api';

export type OutboxMutationKind = 'ORDER_STATUS' | 'UPLOAD_EVIDENCE';

export type OutboxQueueStatus = 'queued' | 'syncing' | 'synced' | 'error';

export interface OutboxStatusPayload {
  status: OrderStatus;
  notes?: string;
  checklistData?: Record<string, unknown>;
  checklistStatus?: ChecklistStatus;
}

export interface OutboxEvidencePayload {
  fulfillmentId?: string;
  evidenceType: EvidenceType;
  capturedAt: string;
  mimeType: SupportedImageMimeType;
  fileKey?: string;
  metadata?: Record<string, unknown>;
}

export interface PersistedOutboxItem {
  clientMutationId: string;
  tenantId: string;
  orderId: string;
  orderFolio: string;
  fulfillmentId?: string;
  kind: OutboxMutationKind;
  summary: string;
  payload: OutboxStatusPayload | OutboxEvidencePayload;
  localPhotoUri?: string;
  status: OutboxQueueStatus;
  retryCount: number;
  errorMessage?: string;
  createdAt: string;
  syncedAt?: string;
}

export interface OutboxStore {
  getAll(tenantId?: string): Promise<PersistedOutboxItem[]>;
  getPending(tenantId?: string): Promise<PersistedOutboxItem[]>;
  enqueue(item: PersistedOutboxItem): Promise<void>;
  updateItem(
    clientMutationId: string,
    patch: Partial<
      Pick<
        PersistedOutboxItem,
        'status' | 'retryCount' | 'errorMessage' | 'syncedAt' | 'payload'
      >
    >
  ): Promise<void>;
  removeItem(clientMutationId: string): Promise<void>;
  clearSynced(tenantId?: string): Promise<void>;
  getCachedUser(): Promise<ApiUser | null>;
  setCachedUser(user: ApiUser | null): Promise<void>;
}
