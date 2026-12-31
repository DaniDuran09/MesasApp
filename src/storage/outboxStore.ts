import * as SQLite from 'expo-sqlite';
import type { ApiUser } from '../types/api';
import type {
  OutboxMutationKind,
  OutboxQueueStatus,
  OutboxStore,
  PersistedOutboxItem,
} from './outboxTypes';

interface OutboxRow {
  client_mutation_id: string;
  tenant_id: string;
  order_id: string;
  order_folio: string;
  fulfillment_id: string | null;
  kind: string;
  summary: string;
  payload_json: string;
  local_photo_uri: string | null;
  status: string;
  retry_count: number;
  error_message: string | null;
  created_at: string;
  synced_at: string | null;
}

interface SessionCacheRow {
  key: string;
  value_json: string;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('mesasapp_offline.db');
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS outbox_mutations (
          client_mutation_id TEXT PRIMARY KEY NOT NULL,
          tenant_id TEXT NOT NULL,
          order_id TEXT NOT NULL,
          order_folio TEXT NOT NULL,
          fulfillment_id TEXT,
          kind TEXT NOT NULL,
          summary TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          local_photo_uri TEXT,
          status TEXT NOT NULL,
          retry_count INTEGER NOT NULL DEFAULT 0,
          error_message TEXT,
          created_at TEXT NOT NULL,
          synced_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_outbox_created_at ON outbox_mutations (created_at ASC);
        CREATE INDEX IF NOT EXISTS idx_outbox_tenant_status ON outbox_mutations (tenant_id, status);
        CREATE TABLE IF NOT EXISTS session_cache (
          key TEXT PRIMARY KEY NOT NULL,
          value_json TEXT NOT NULL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

function rowToItem(row: OutboxRow): PersistedOutboxItem {
  let payload: PersistedOutboxItem['payload'];
  try {
    payload = JSON.parse(row.payload_json) as PersistedOutboxItem['payload'];
  } catch {
    payload = { status: 'loading' };
  }

  return {
    clientMutationId: row.client_mutation_id,
    tenantId: row.tenant_id,
    orderId: row.order_id,
    orderFolio: row.order_folio,
    fulfillmentId: row.fulfillment_id ?? undefined,
    kind: row.kind as OutboxMutationKind,
    summary: row.summary,
    payload,
    localPhotoUri: row.local_photo_uri ?? undefined,
    status: row.status as OutboxQueueStatus,
    retryCount: row.retry_count,
    errorMessage: row.error_message ?? undefined,
    createdAt: row.created_at,
    syncedAt: row.synced_at ?? undefined,
  };
}

export const outboxStore: OutboxStore = {
  async getAll(tenantId?: string): Promise<PersistedOutboxItem[]> {
    const db = await getDatabase();
    const rows = tenantId
      ? await db.getAllAsync<OutboxRow>(
          'SELECT * FROM outbox_mutations WHERE tenant_id = ? ORDER BY created_at ASC',
          [tenantId]
        )
      : await db.getAllAsync<OutboxRow>(
          'SELECT * FROM outbox_mutations ORDER BY created_at ASC'
        );
    return rows.map(rowToItem);
  },

  async getPending(tenantId?: string): Promise<PersistedOutboxItem[]> {
    const db = await getDatabase();
    const rows = tenantId
      ? await db.getAllAsync<OutboxRow>(
          "SELECT * FROM outbox_mutations WHERE tenant_id = ? AND status IN ('queued', 'error', 'syncing') ORDER BY created_at ASC",
          [tenantId]
        )
      : await db.getAllAsync<OutboxRow>(
          "SELECT * FROM outbox_mutations WHERE status IN ('queued', 'error', 'syncing') ORDER BY created_at ASC"
        );
    return rows.map(rowToItem);
  },

  async enqueue(item: PersistedOutboxItem): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO outbox_mutations (
        client_mutation_id,
        tenant_id,
        order_id,
        order_folio,
        fulfillment_id,
        kind,
        summary,
        payload_json,
        local_photo_uri,
        status,
        retry_count,
        error_message,
        created_at,
        synced_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.clientMutationId,
        item.tenantId,
        item.orderId,
        item.orderFolio,
        item.fulfillmentId ?? null,
        item.kind,
        item.summary,
        JSON.stringify(item.payload),
        item.localPhotoUri ?? null,
        item.status,
        item.retryCount,
        item.errorMessage ?? null,
        item.createdAt,
        item.syncedAt ?? null,
      ]
    );
  },

  async updateItem(clientMutationId, patch): Promise<void> {
    const db = await getDatabase();
    const sets: string[] = [];
    const params: (string | number | null)[] = [];

    if (patch.status !== undefined) {
      sets.push('status = ?');
      params.push(patch.status);
    }
    if (patch.retryCount !== undefined) {
      sets.push('retry_count = ?');
      params.push(patch.retryCount);
    }
    if ('errorMessage' in patch) {
      sets.push('error_message = ?');
      params.push(patch.errorMessage ?? null);
    }
    if ('syncedAt' in patch) {
      sets.push('synced_at = ?');
      params.push(patch.syncedAt ?? null);
    }
    if (patch.payload !== undefined) {
      sets.push('payload_json = ?');
      params.push(JSON.stringify(patch.payload));
    }

    if (sets.length === 0) return;

    params.push(clientMutationId);
    await db.runAsync(
      `UPDATE outbox_mutations SET ${sets.join(', ')} WHERE client_mutation_id = ?`,
      params
    );
  },

  async removeItem(clientMutationId: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM outbox_mutations WHERE client_mutation_id = ?', [
      clientMutationId,
    ]);
  },

  async clearSynced(tenantId?: string): Promise<void> {
    const db = await getDatabase();
    if (tenantId) {
      await db.runAsync(
        "DELETE FROM outbox_mutations WHERE tenant_id = ? AND status = 'synced'",
        [tenantId]
      );
    } else {
      await db.runAsync("DELETE FROM outbox_mutations WHERE status = 'synced'");
    }
  },

  async getCachedUser(): Promise<ApiUser | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<SessionCacheRow>(
      "SELECT key, value_json FROM session_cache WHERE key = 'current_user'"
    );
    if (!row) return null;
    try {
      return JSON.parse(row.value_json) as ApiUser;
    } catch {
      return null;
    }
  },

  async setCachedUser(user: ApiUser | null): Promise<void> {
    const db = await getDatabase();
    if (!user) {
      await db.runAsync("DELETE FROM session_cache WHERE key = 'current_user'");
      return;
    }
    await db.runAsync(
      "INSERT OR REPLACE INTO session_cache (key, value_json) VALUES ('current_user', ?)",
      [JSON.stringify(user)]
    );
  },
};
