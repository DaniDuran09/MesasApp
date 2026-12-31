import type { ApiUser } from '../types/api';
import type { OutboxStore, PersistedOutboxItem } from './outboxTypes';

const OUTBOX_STORAGE_KEY = 'mesasapp.outbox_mutations.v1';
const USER_STORAGE_KEY = 'mesasapp.cached_user.v1';

let memoryOutbox: PersistedOutboxItem[] = [];
let memoryUser: ApiUser | null = null;

function readItems(): PersistedOutboxItem[] {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(OUTBOX_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as PersistedOutboxItem[];
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // Ignore storage read errors
  }
  return memoryOutbox;
}

function writeItems(items: PersistedOutboxItem[]): void {
  const sorted = [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  memoryOutbox = sorted;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(sorted));
    }
  } catch {
    // Ignore quota/storage errors
  }
}

export const outboxStore: OutboxStore = {
  async getAll(tenantId?: string): Promise<PersistedOutboxItem[]> {
    const items = readItems();
    return tenantId ? items.filter((item) => item.tenantId === tenantId) : items;
  },

  async getPending(tenantId?: string): Promise<PersistedOutboxItem[]> {
    const items = await outboxStore.getAll(tenantId);
    return items.filter(
      (item) =>
        item.status === 'queued' || item.status === 'error' || item.status === 'syncing'
    );
  },

  async enqueue(item: PersistedOutboxItem): Promise<void> {
    const items = readItems();
    const index = items.findIndex(
      (existing) => existing.clientMutationId === item.clientMutationId
    );
    if (index >= 0) {
      items[index] = item;
    } else {
      items.push(item);
    }
    writeItems(items);
  },

  async updateItem(clientMutationId, patch): Promise<void> {
    const items = readItems();
    const next = items.map((item) =>
      item.clientMutationId === clientMutationId
        ? {
            ...item,
            ...patch,
          }
        : item
    );
    writeItems(next);
  },

  async removeItem(clientMutationId: string): Promise<void> {
    const items = readItems();
    writeItems(items.filter((item) => item.clientMutationId !== clientMutationId));
  },

  async clearSynced(tenantId?: string): Promise<void> {
    const items = readItems();
    writeItems(
      items.filter(
        (item) =>
          item.status !== 'synced' || (tenantId ? item.tenantId !== tenantId : false)
      )
    );
  },

  async getCachedUser(): Promise<ApiUser | null> {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(USER_STORAGE_KEY);
        return raw ? (JSON.parse(raw) as ApiUser) : null;
      }
    } catch {
      // Ignore storage errors
    }
    return memoryUser;
  },

  async setCachedUser(user: ApiUser | null): Promise<void> {
    memoryUser = user;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        if (!user) {
          window.localStorage.removeItem(USER_STORAGE_KEY);
        } else {
          window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
        }
      }
    } catch {
      // Ignore storage errors
    }
  },
};
