export type ApiConnectionMode = 'auto' | 'live' | 'mock';

export interface StoredTokens {
  accessToken: string | null;
  refreshToken: string | null;
}

const KEYS = {
  accessToken: 'mesasapp.access_token',
  refreshToken: 'mesasapp.refresh_token',
  apiBaseUrl: 'mesasapp.api_base_url',
  apiMode: 'mesasapp.api_mode',
} as const;

const memoryFallback = new Map<string, string>();

function readStorage(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return memoryFallback.get(key) ?? null;
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (value === null) {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, value);
      }
      return;
    }
  } catch {
    // Ignore storage access errors
  }
  if (value === null) {
    memoryFallback.delete(key);
  } else {
    memoryFallback.set(key, value);
  }
}

export const tokenStore = {
  async getTokens(): Promise<StoredTokens> {
    return {
      accessToken: readStorage(KEYS.accessToken),
      refreshToken: readStorage(KEYS.refreshToken),
    };
  },

  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    writeStorage(KEYS.accessToken, accessToken);
    writeStorage(KEYS.refreshToken, refreshToken);
  },

  async clearTokens(): Promise<void> {
    writeStorage(KEYS.accessToken, null);
    writeStorage(KEYS.refreshToken, null);
  },

  async getApiBaseUrl(): Promise<string | null> {
    return readStorage(KEYS.apiBaseUrl);
  },

  async setApiBaseUrl(url: string | null): Promise<void> {
    const trimmed = url?.trim();
    writeStorage(KEYS.apiBaseUrl, trimmed ? trimmed : null);
  },

  async getApiMode(): Promise<ApiConnectionMode> {
    const raw = readStorage(KEYS.apiMode);
    if (raw === 'live' || raw === 'mock' || raw === 'auto') {
      return raw;
    }
    return 'auto';
  },

  async setApiMode(mode: ApiConnectionMode): Promise<void> {
    writeStorage(KEYS.apiMode, mode);
  },
};
