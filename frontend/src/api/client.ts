import { getLang } from '../prefs';

// Thin HTTP client for the Qaryati API (/api/v1). Converts the backend's
// error format { error: { status, message, requestId } } into ApiError.
// In development Vite proxies /api/v1; the public build sets VITE_API_BASE to
// the deployed API.
const BASE = (import.meta.env.VITE_API_BASE ?? '/api/v1').replace(/\/$/, '');
const SLOW_MS = 3500;
const TOKEN_KEY = 'qaryati.token';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public requestId?: string,
    public retryAfter?: number,
  ) {
    super(message);
  }
}

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string | null) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable: session lasts for this tab only */
    }
  },
};

// The free hosting plan puts the API to sleep when idle, and the first request
// can take up to a minute. Requests slower than SLOW_MS are reported so the UI
// can explain the wait instead of looking frozen.
let slowCount = 0;
const slowListeners = new Set<(waiting: boolean) => void>();
function setSlow(delta: number) {
  const before = slowCount > 0;
  slowCount += delta;
  if (before !== slowCount > 0)
    slowListeners.forEach((fn) => fn(slowCount > 0));
}
export function onServerWaiting(fn: (waiting: boolean) => void) {
  slowListeners.add(fn);
  return () => {
    slowListeners.delete(fn);
  };
}

const tr = (ar: string, en: string) => (getLang() === 'ar' ? ar : en);

type Query = Record<string, string | number | undefined | null>;

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; query?: Query } = {},
): Promise<T> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(options.query ?? {}))
    if (value !== undefined && value !== null && value !== '')
      params.set(key, String(value));
  const url = `${BASE}${path}${params.size ? `?${params}` : ''}`;
  const headers: Record<string, string> = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  let slow = false;
  const timer = setTimeout(() => {
    slow = true;
    setSlow(1);
  }, SLOW_MS);
  try {
    res = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(
      0,
      tr(
        'تعذّر الاتصال بالخادم. قد يكون في طور التشغيل، حاول مرة أخرى بعد قليل.',
        'Could not reach the server. It may still be starting up; try again in a moment.',
      ),
    );
  } finally {
    clearTimeout(timer);
    if (slow) setSlow(-1);
  }
  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (!res.ok) {
    const err = (
      data as { error?: { message?: string | string[]; requestId?: string } }
    )?.error;
    const raw = err?.message;
    const message = Array.isArray(raw) ? raw.join(' • ') : raw;
    throw new ApiError(
      res.status,
      friendly(res.status, message),
      err?.requestId,
      Number(res.headers.get('retry-after')) || undefined,
    );
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function friendly(status: number, message?: string): string {
  switch (status) {
    case 401:
      return tr(
        'يجب تسجيل الدخول (أو انتهت الجلسة).',
        'Please sign in (or your session expired).',
      );
    case 403:
      return tr(
        'صلاحياتك لا تسمح بهذه العملية.',
        'Your role does not allow this action.',
      );
    case 409:
      return tr(
        `تعارض في البيانات: ${message ?? ''} — أعد تحميل الصفحة وحاول مرة أخرى.`,
        `Conflict: ${message ?? ''} — reload the page and try again.`,
      );
    case 502:
    case 503:
      return tr(
        'الخدمة غير متاحة حالياً، حاول بعد قليل.',
        'The service is unavailable right now, please try again shortly.',
      );
    case 429:
      return tr(
        'طلبات كثيرة، انتظر قليلاً ثم حاول.',
        'Too many requests — wait a moment and retry.',
      );
    default:
      return (
        message ??
        tr(`خطأ غير متوقع (${status})`, `Unexpected error (${status})`)
      );
  }
}
