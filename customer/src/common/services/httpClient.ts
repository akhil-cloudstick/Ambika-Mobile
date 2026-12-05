import { fromApi, rememberToken, toApi } from "./apiContract";
import { getToken } from "./tokenStorage";

// ===== ENVIRONMENT =====
// Flip this before building. false = production.
const isDevelopment = false;
// 10.0.2.2 is the Android emulator's alias for the host; a physical device needs the LAN IP via EXPO_PUBLIC_API_BASE_URL.
const DEV_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://10.0.2.2:8080/api/v1/customer";
// Supplied per build through EXPO_PUBLIC_API_BASE_URL (eas.json / .env).
const PROD_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://10.0.2.2:8080/api/v1/customer";

export const RAZORPAY_CHECKOUT_URL = "https://checkout.razorpay.com/v1/checkout.js";

export const API_BASE_URL = isDevelopment ? DEV_URL : PROD_URL;

export const WS_BASE_URL = API_BASE_URL.replace(/^http/, "ws").replace(/\/api\/v1\/customer$/, "/api/v1/customer/ws");

// Upload URLs come back root-relative (/uploads/…) and RN has no page origin to resolve them against.
export const ORIGIN_BASE_URL = API_BASE_URL.replace(/\/api\/v1\/customer.*$/, "");

// For the few endpoints outside the /customer prefix (branding).
export function originFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetchWithTimeout(`${ORIGIN_BASE_URL}/api/v1${path}`, init ?? {});
}

export function resolveAssetUrl(url: string | undefined | null): string | undefined {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return `${ORIGIN_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

const REQUEST_TIMEOUT_MS = 30000;

export const ERROR_MESSAGES = {
  network: "Can't reach the server. Check your internet connection and try again.",
  timeout: "The server is taking too long to respond. Please try again.",
  sessionExpired: "Your session has expired. Please sign in again.",
  forbidden: "You don't have access to this.",
  notFound: "We couldn't find what you were looking for.",
  rateLimited: "Too many attempts. Please wait a moment and try again.",
  server: "Something went wrong on our side. Please try again in a moment.",
  generic: "Something went wrong. Please try again.",
} as const;

export class ApiError extends Error {
  status: number;
  body: unknown;
  isNetworkError: boolean;
  constructor(status: number, message: string, body: unknown, isNetworkError = false) {
    super(message);
    this.status = status;
    this.body = body;
    this.isNetworkError = isNetworkError;
  }
}

// The one place a caught error becomes user-facing text.
export function messageFrom(err: unknown, fallback: string = ERROR_MESSAGES.generic): string {
  return err instanceof ApiError && err.message ? err.message : fallback;
}

// True when the server answered and refused; false for offline, timeouts and 5xx.
export function isTokenRejected(err: unknown): boolean {
  return err instanceof ApiError && !err.isNetworkError && err.status >= 400 && err.status < 500;
}

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

function statusMessage(status: number, serverMessage: string | undefined): string {
  if (status === 401) return serverMessage || ERROR_MESSAGES.sessionExpired;
  if (status >= 500) return ERROR_MESSAGES.server;
  if (serverMessage) return serverMessage;
  if (status === 403) return ERROR_MESSAGES.forbidden;
  if (status === 404) return ERROR_MESSAGES.notFound;
  if (status === 429) return ERROR_MESSAGES.rateLimited;
  return ERROR_MESSAGES.generic;
}

function parseBody(text: string): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    const timedOut = controller.signal.aborted;
    throw new ApiError(0, timedOut ? ERROR_MESSAGES.timeout : ERROR_MESSAGES.network, err, true);
  } finally {
    clearTimeout(timer);
  }
}

export function toQueryString(params?: Record<string, string | number | boolean | undefined>): string {
  if (!params) return "";
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== "");
  if (entries.length === 0) return "";
  const usp = new URLSearchParams();
  for (const [k, v] of entries) usp.set(k, String(v));
  return `?${usp.toString()}`;
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
  // login/forgot-password/reset-password/device-login are the only public customer routes.
  skipAuth?: boolean;
};

// Full URL of a customer API path, for downloads that can't go through apiRequest.
export function apiUrl(path: string, method = "GET"): string {
  return `${ORIGIN_BASE_URL}/api/v1${toApi(method, `/customer${path}`, undefined).path}`;
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { body, params, skipAuth } = opts;
  const token = skipAuth ? null : await getToken();
  if (token) rememberToken(token);
  // paths here are relative to /api/v1/customer; the adapter maps them onto /api/v1/customers/:customer_id
  const req = toApi(opts.method ?? "GET", `/customer${path}${toQueryString(params)}`, body, token);
  const url = `${ORIGIN_BASE_URL}/api/v1${req.path}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetchWithTimeout(url, {
    method: req.method,
    headers,
    body: req.body !== undefined ? JSON.stringify(req.body) : undefined,
  });

  const raw = parseBody(await res.text());
  const data = (raw !== undefined ? fromApi(raw, req) : undefined) as any;

  if (!res.ok) {
    const serverMessage = typeof data?.error === "string" ? data.error : typeof data?.message === "string" ? data.message : undefined;
    if (res.status === 401 && token) onUnauthorized?.();
    throw new ApiError(res.status, statusMessage(res.status, serverMessage), data);
  }

  return data as T;
}

// Unwraps the house envelope ({success, data} / {success, error}) — see backend/internal/platform/httpx.
export async function apiRequestEnveloped<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const envelope = await apiRequest<{ success: boolean; data?: T; message?: T; error?: string }>(path, opts);
  if (envelope && envelope.success === false) {
    throw new ApiError(200, envelope.error || ERROR_MESSAGES.generic, envelope);
  }
  // Action confirmations carry a plain string under `message` instead of `data` (httpx.SuccessMessage).
  return (envelope?.data !== undefined ? envelope.data : envelope?.message) as T;
}
