/**
 * Minimal API client.
 * - The short-lived access token lives only in memory (never localStorage),
 *   so it can't be stolen by a script reading storage.
 * - The refresh token is an httpOnly cookie set by the API; JS never sees it.
 * - On a 401 we transparently refresh once and retry.
 */
import type { User } from './types';

// Empty: requests go to this website, which forwards /api to the API (next.config.ts).
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '');
const CLIENT_APP = 'web';

let accessToken: string | null = null;
let refreshing: Promise<SessionResponse | null> | null = null;
let onSessionChange: ((user: User | null) => void) | null = null;

export interface SessionResponse {
  user: User;
  accessToken: string;
}

export class ApiRequestError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export function setSessionListener(fn: (user: User | null) => void) {
  onSessionChange = fn;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
}

async function rawRequest(path: string, init: RequestInit = {}, withAuth = true) {
  const headers = new Headers(init.headers);
  headers.set('X-Client-App', CLIENT_APP);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (withAuth && accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  return fetch(`${API_URL}${path}`, { ...init, headers, credentials: 'include' });
}

async function parseResponse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiRequestError(
      res.status,
      data?.error?.message ?? `Request failed (${res.status})`,
      data?.error?.code,
    );
  }
  return data as T;
}

/** Try to restore / renew the session using the refresh cookie. */
export function refreshSession(): Promise<SessionResponse | null> {
  if (!refreshing) {
    refreshing = rawRequest('/api/auth/refresh', { method: 'POST' }, false)
      .then(async (res) => {
        if (!res.ok) {
          accessToken = null;
          onSessionChange?.(null);
          return null;
        }
        const data = (await res.json()) as SessionResponse;
        accessToken = data.accessToken;
        onSessionChange?.(data.user);
        return data;
      })
      .catch(() => null)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res = await rawRequest(path, init);
  if (res.status === 401 && !path.startsWith('/api/auth/')) {
    const session = await refreshSession();
    if (session) res = await rawRequest(path, init);
  }
  return parseResponse<T>(res);
}

export const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) });

export async function authRequest(path: string, body: unknown): Promise<SessionResponse> {
  const res = await rawRequest(path, { method: 'POST', body: JSON.stringify(body) }, false);
  const data = await parseResponse<SessionResponse>(res);
  accessToken = data.accessToken;
  return data;
}

export async function logoutRequest() {
  try {
    await rawRequest('/api/auth/logout', { method: 'POST' }, false);
  } finally {
    accessToken = null;
  }
}

/**
 * A price in a given currency. The format is fixed (not the visitor's locale)
 * so the page the server renders and the page the browser shows always match;
 * "narrowSymbol" still gives each currency its usual sign (₦, $, €, £, …).
 * Components should use useMoney() from SettingsContext for the branch's currency.
 */
export function formatMoney(value: number, code: string | null | undefined) {
  code = code || 'NGN';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
      maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value);
  } catch {
    return `${code} ${value.toFixed(2)}`;
  }
}
