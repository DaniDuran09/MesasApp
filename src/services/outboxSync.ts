import * as Crypto from 'expo-crypto';
import { outboxStore } from '../storage/outboxStore';
import {
  OutboxEvidencePayload,
  OutboxStatusPayload,
  PersistedOutboxItem,
} from '../storage/outboxTypes';
import { ApiClientError } from '../types/api';
import { ordersApi, storageApi } from './endpoints';
import { uploadToPresignedUrl } from './mediaService';

export function createMutationUuid(): string {
  try {
    return Crypto.randomUUID();
  } catch {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `mut-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export interface SyncProcessResult {
  syncedCount: number;
  failedCount: number;
  authAborted: boolean;
  items: PersistedOutboxItem[];
}

export async function processOutboxQueue(
  tenantId: string,
  effectiveOnline: boolean
): Promise<SyncProcessResult> {
  if (!effectiveOnline) {
    const items = await outboxStore.getAll(tenantId);
    return { syncedCount: 0, failedCount: 0, authAborted: false, items };
  }

  const pending = await outboxStore.getPending(tenantId);
  let syncedCount = 0;
  let failedCount = 0;
  let authAborted = false;

  for (const item of pending) {
    await outboxStore.updateItem(item.clientMutationId, {
      status: 'syncing',
      errorMessage: undefined,
    });

    try {
      if (item.kind === 'ORDER_STATUS') {
        const payload = item.payload as OutboxStatusPayload;
        await ordersApi.updateStatus(item.orderId, {
          status: payload.status,
          notes: payload.notes,
          checklistData: payload.checklistData,
          checklistStatus: payload.checklistStatus,
          clientMutationId: item.clientMutationId,
        });
      } else if (item.kind === 'UPLOAD_EVIDENCE') {
        const payload = item.payload as OutboxEvidencePayload;
        let resolvedFileKey = payload.fileKey;

        // 3-Step Presigned Upload Protocol (API_FRONTEND.md Sec. 6)
        if (!resolvedFileKey) {
          const uploadTicket = await storageApi.getUploadUrl(payload.mimeType);
          if (item.localPhotoUri) {
            await uploadToPresignedUrl(
              uploadTicket.uploadUrl,
              item.localPhotoUri,
              payload.mimeType
            );
          } else {
            await uploadToPresignedUrl(
              uploadTicket.uploadUrl,
              'mock://generated-evidence',
              payload.mimeType
            );
          }
          resolvedFileKey = uploadTicket.fileKey;
          await outboxStore.updateItem(item.clientMutationId, {
            payload: { ...payload, fileKey: resolvedFileKey },
          });
        }

        await ordersApi.addEvidence(item.orderId, {
          fulfillmentId: payload.fulfillmentId ?? item.fulfillmentId,
          fileKey: resolvedFileKey,
          evidenceType: payload.evidenceType,
          capturedAt: payload.capturedAt,
          metadata: payload.metadata,
          clientMutationId: item.clientMutationId,
        });
      }

      await outboxStore.updateItem(item.clientMutationId, {
        status: 'synced',
        errorMessage: undefined,
        syncedAt: new Date().toISOString(),
      });
      syncedCount++;
    } catch (error) {
      if (error instanceof ApiClientError && (error.status === 401 || error.code === 'UNAUTHORIZED')) {
        // Never wipe or discard offline driver mutations if session token expired
        await outboxStore.updateItem(item.clientMutationId, {
          status: 'queued',
          errorMessage: 'Sesión expirada; inicia sesión nuevamente para reanudar.',
        });
        authAborted = true;
        break;
      }

      const message =
        error instanceof ApiClientError
          ? `${error.code}: ${error.message}`
          : 'Error temporal de sincronización.';

      await outboxStore.updateItem(item.clientMutationId, {
        status: 'error',
        retryCount: item.retryCount + 1,
        errorMessage: message,
      });
      failedCount++;
    }
  }

  const items = await outboxStore.getAll(tenantId);
  return { syncedCount, failedCount, authAborted, items };
}
