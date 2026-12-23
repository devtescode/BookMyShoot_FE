// Normalize the configured API URL so it always points at the backend's `/api` prefix.
function resolveBaseUrl(): string {
  const raw = (
    (import.meta.env.VITE_BOOKMYSHOOT_API_URL as string | undefined) ||
    (import.meta.env.VITE_API_URL as string | undefined) ||
    'http://localhost:5000/api'
  ).replace(/\/+$/, '');

  return raw.endsWith('/api') ? raw : `${raw}/api`;
}

export const API_BASE_URL = resolveBaseUrl();
const BASE_URL = API_BASE_URL;

const TOKEN_KEY = 'bms_token';
const ADMIN_TOKEN_KEY = 'bms_admin_token';

export function getToken(key: string = TOKEN_KEY): string | null {
  return localStorage.getItem(key);
}

export function setToken(token: string | null, key: string = TOKEN_KEY) {
  if (token) localStorage.setItem(key, token);
  else localStorage.removeItem(key);
}

export function getAdminToken(): string | null {
  return getToken(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token: string | null) {
  setToken(token, ADMIN_TOKEN_KEY);
}

type ApiOptions = RequestInit & { json?: unknown; tokenKey?: string };

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const token = getToken(options.tokenKey ?? TOKEN_KEY);
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
    ...options,
    headers,
    body: options.json !== undefined ? JSON.stringify(options.json) : options.body,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message = (data && (data.message || data.error)) || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return data as T;
}

export const apiClient = {
  get: <T>(path: string) => api<T>(path),
  post: <T>(path: string, body?: unknown) => api<T>(path, { method: 'POST', json: body }),
  patch: <T>(path: string, body?: unknown) => api<T>(path, { method: 'PATCH', json: body }),
  put: <T>(path: string, body?: unknown) => api<T>(path, { method: 'PUT', json: body }),
  del: <T>(path: string) => api<T>(path, { method: 'DELETE' }),
};

export const adminApiClient = {
  get: <T>(path: string) => api<T>(path, { tokenKey: ADMIN_TOKEN_KEY }),
  post: <T>(path: string, body?: unknown) => api<T>(path, { method: 'POST', json: body, tokenKey: ADMIN_TOKEN_KEY }),
  patch: <T>(path: string, body?: unknown) => api<T>(path, { method: 'PATCH', json: body, tokenKey: ADMIN_TOKEN_KEY }),
  put: <T>(path: string, body?: unknown) => api<T>(path, { method: 'PUT', json: body, tokenKey: ADMIN_TOKEN_KEY }),
  del: <T>(path: string) => api<T>(path, { method: 'DELETE', tokenKey: ADMIN_TOKEN_KEY }),
};
