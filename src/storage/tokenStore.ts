import * as SecureStore from 'expo-secure-store';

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

export const tokenStore = {
  async getTokens(): Promise<StoredTokens> {
    const [accessToken, refreshToken] = await Promise.all([
      SecureStore.getItemAsync(KEYS.accessToken),
      SecureStore.getItemAsync(KEYS.refreshToken),
    ]);
    return { accessToken, refreshToken };
  },

  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      SecureStore.setItemAsync(KEYS.accessToken, accessToken),
      SecureStore.setItemAsync(KEYS.refreshToken, refreshToken),
    ]);
  },

  async clearTokens(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(KEYS.accessToken),
      SecureStore.deleteItemAsync(KEYS.refreshToken),
    ]);
  },

  async getApiBaseUrl(): Promise<string | null> {
    return SecureStore.getItemAsync(KEYS.apiBaseUrl);
  },

  async setApiBaseUrl(url: string | null): Promise<void> {
    const trimmed = url?.trim();
    if (!trimmed) {
      await SecureStore.deleteItemAsync(KEYS.apiBaseUrl);
      return;
    }
    await SecureStore.setItemAsync(KEYS.apiBaseUrl, trimmed);
  },

  async getApiMode(): Promise<ApiConnectionMode> {
    const raw = await SecureStore.getItemAsync(KEYS.apiMode);
    if (raw === 'live' || raw === 'mock' || raw === 'auto') {
      return raw;
    }
    return 'auto';
  },

  async setApiMode(mode: ApiConnectionMode): Promise<void> {
    await SecureStore.setItemAsync(KEYS.apiMode, mode);
  },
};
