function resolveApiBase(): string {
  if (import.meta.env.DEV) return '/api';

  const rawApiUrl = import.meta.env.VITE_API_URL?.trim();
  if (!rawApiUrl) return '/api';

  const normalized = rawApiUrl.replace(/\/+$/, '').replace(/\/api$/, '');
  return `${normalized}/api`;
}

const API_BASE = resolveApiBase();

// Mutex for token refresh to prevent race conditions
let refreshPromise: Promise<boolean> | null = null;

async function readErrorDetail(res: Response, fallback: string): Promise<string> {
  try {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const err = await res.json();
      if (typeof err?.detail === 'string' && err.detail.trim()) return err.detail;
      if (typeof err?.message === 'string' && err.message.trim()) return err.message;
    } else {
      const text = await res.text();
      if (text.trim()) return text.trim();
    }
  } catch {
    // Ignore parse failures and fall back to the provided message.
  }
  return fallback;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = localStorage.getItem('access_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: 'include',
      headers,
    });
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Network error: ${error.message}`
        : 'Network error: Unable to reach the server',
    );
  }

  if (res.status === 401) {
    // Auth endpoints return 401 for bad credentials — do NOT attempt token
    // refresh or silent redirect; just propagate the backend error message.
    const isAuthEndpoint =
      path.startsWith('/auth/') && path !== '/auth/me';
    if (isAuthEndpoint) {
      throw new Error(await readErrorDetail(res, 'Authentication failed'));
    }

    // For protected endpoints, try to refresh the token
    const refreshed = await getOrRefreshToken();
    if (refreshed) {
      headers['Authorization'] = `Bearer ${localStorage.getItem('access_token')}`;
      const retry = await fetch(`${API_BASE}${path}`, {
        ...options,
        credentials: 'include',
        headers,
      });
      if (!retry.ok) {
        throw new Error(await readErrorDetail(retry, `Request failed (${retry.status})`));
      }
      if (retry.status === 204) return undefined as T;
      return retry.json();
    }
    // Refresh failed — clear and redirect
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    window.location.href = '/login';
    throw new Error('Session expired');
  }

  if (!res.ok) {
    throw new Error(await readErrorDetail(res, `Request failed (${res.status})`));
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

function getOrRefreshToken(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = tryRefreshToken().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

async function tryRefreshToken(): Promise<boolean> {
  const refreshToken = localStorage.getItem('refresh_token');
  if (!refreshToken) return false;

  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('refresh_token', data.refresh_token);
    return true;
  } catch {
    return false;
  }
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),

  // Auth endpoints
  auth: {
    google: (credential: string) =>
      request<import('../types').Token>('/auth/google', {
        method: 'POST',
        body: JSON.stringify({ credential }),
      }),
    sendOtp: (email: string, full_name?: string) =>
      request<{ message: string }>('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email, full_name: full_name || '' }),
      }),
    verifyOtp: (email: string, otp_code: string, full_name?: string) =>
      request<import('../types').Token>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp_code, full_name: full_name || '' }),
      }),
  },

  // AI Agent endpoints
  ai: {
    generatePlan: (prompt: string) =>
      request<import('../types').AIPlanResponse>('/ai/generate-plan', {
        method: 'POST',
        body: JSON.stringify({ prompt }),
      }),
    listPlans: () => request<import('../types').AIPlanListItem[]>('/ai/plans'),
    getPlan: (id: string) => request<import('../types').AIPlanResponse>(`/ai/plans/${id}`),
    applyPlan: (id: string) =>
      request<import('../types').AIApplyResponse>(`/ai/plans/${id}/apply`, { method: 'POST' }),
    rejectPlan: (id: string) =>
      request<{ message: string }>(`/ai/plans/${id}/reject`, { method: 'POST' }),
    coach: (question: string) =>
      request<import('../types').AICoachingResponse>('/ai/coach', {
        method: 'POST',
        body: JSON.stringify({ question }),
      }),
  },
};
