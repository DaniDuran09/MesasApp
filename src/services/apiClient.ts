import { ApiConnectionMode, tokenStore } from '../storage/tokenStore';
import { ApiClientError, ApiErrorEnvelope, RefreshResponse } from '../types/api';
import { mockBackend } from './mockBackend';

export type EffectiveBackendMode = 'live' | 'mock';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  skipRefresh?: boolean;
  timeoutMs?: number;
}

const ENV_API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');

class ApiClient {
  private configuredUrl: string = ENV_API_URL;
  private modePreference: ApiConnectionMode = 'auto';
  private initialized = false;
  private refreshPromise: Promise<string | null> | null = null;
  private authFailureListener: (() => void) | null = null;

  async init(): Promise<void> {
    if (this.initialized) return;
    const [savedUrl, savedMode] = await Promise.all([
      tokenStore.getApiBaseUrl(),
      tokenStore.getApiMode(),
    ]);
    this.configuredUrl = (savedUrl ?? ENV_API_URL).trim().replace(/\/+$/, '');
    this.modePreference = savedMode;
    this.initialized = true;
  }

  setAuthFailureListener(listener: (() => void) | null): void {
    this.authFailureListener = listener;
  }

  getConfiguredUrl(): string {
    return this.configuredUrl;
  }

  getModePreference(): ApiConnectionMode {
    return this.modePreference;
  }

  getEffectiveMode(): EffectiveBackendMode {
    if (this.modePreference === 'mock') return 'mock';
    if (this.modePreference === 'live') return this.configuredUrl ? 'live' : 'mock';
    return this.configuredUrl ? 'live' : 'mock';
  }

  async setConnectionConfig(url: string | null, mode: ApiConnectionMode): Promise<void> {
    const cleanUrl = (url ?? '').trim().replace(/\/+$/, '');
    this.configuredUrl = cleanUrl;
    this.modePreference = mode;
    this.initialized = true;
    await Promise.all([tokenStore.setApiBaseUrl(cleanUrl || null), tokenStore.setApiMode(mode)]);
  }

  private async refreshAccessToken(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        const { refreshToken } = await tokenStore.getTokens();
        if (!refreshToken) {
          return null;
        }

        let refreshed: RefreshResponse;
        if (this.getEffectiveMode() === 'mock') {
          refreshed = await mockBackend.request<RefreshResponse>(
            'POST',
            '/api/v1/auth/refresh',
            { refreshToken },
            null
          );
        } else {
          const response = await fetch(`${this.configuredUrl}/api/v1/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
          });
          if (!response.ok) {
            return null;
          }
          refreshed = (await response.json()) as RefreshResponse;
        }

        const nextRefresh = refreshed.refreshToken ?? refreshToken;
        await tokenStore.setTokens(refreshed.accessToken, nextRefresh);
        return refreshed.accessToken;
      } catch {
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    await this.init();

    const method = options.method ?? 'GET';
    const requiresAuth = options.auth !== false;
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;

    const tokens = requiresAuth ? await tokenStore.getTokens() : { accessToken: null, refreshToken: null };
    const effectiveMode = this.getEffectiveMode();

    if (effectiveMode === 'mock') {
      try {
        return await mockBackend.request<T>(
          method,
          normalizedPath,
          options.body,
          tokens.accessToken
        );
      } catch (err) {
        if (
          err instanceof ApiClientError &&
          err.status === 401 &&
          requiresAuth &&
          !options.skipRefresh
        ) {
          const newAccess = await this.refreshAccessToken();
          if (newAccess) {
            return mockBackend.request<T>(method, normalizedPath, options.body, newAccess);
          }
          await tokenStore.clearTokens();
          this.authFailureListener?.();
        }
        throw err;
      }
    }

    const executeFetch = async (bearer: string | null): Promise<Response> => {
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };
      if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json';
      }
      if (requiresAuth && bearer) {
        headers.Authorization = `Bearer ${bearer}`;
      }

      const controller = new AbortController();
      const timeoutMs = options.timeoutMs ?? 12000;
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        return await fetch(`${this.configuredUrl}${normalizedPath}`, {
          method,
          headers,
          body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
          signal: controller.signal,
        });
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          throw new ApiClientError(
            0,
            'NETWORK_ERROR',
            'Tiempo de espera agotado al conectar con el servidor.'
          );
        }
        throw new ApiClientError(
          0,
          'NETWORK_ERROR',
          'No fue posible conectar con el servidor backend.'
        );
      } finally {
        clearTimeout(timer);
      }
    };

    let response = await executeFetch(tokens.accessToken);

    if (response.status === 401 && requiresAuth && !options.skipRefresh) {
      const nextAccess = await this.refreshAccessToken();
      if (nextAccess) {
        response = await executeFetch(nextAccess);
      } else {
        await tokenStore.clearTokens();
        this.authFailureListener?.();
      }
    }

    if (!response.ok) {
      let envelope: ApiErrorEnvelope | null = null;
      try {
        envelope = (await response.json()) as ApiErrorEnvelope;
      } catch {
        // Response wasn't JSON
      }
      throw new ApiClientError(
        response.status,
        envelope?.error ?? 'VALIDATION_ERROR',
        envelope?.message ?? `Error HTTP ${response.status}`,
        envelope?.details
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const text = await response.text();
    if (!text) {
      return undefined as T;
    }
    return JSON.parse(text) as T;
  }

  async getMockInventoryLogs() {
    await this.init();
    const { accessToken } = await tokenStore.getTokens();
    return mockBackend.getInventoryLogs(accessToken);
  }
}

export const apiClient = new ApiClient();
