import { Session, Message, AgentConfig, ElevenLabsVoice, KnowledgeDoc, DashboardStats, User } from '../types';

const BASE = '/api';

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = fetch(`${BASE}/auth/refresh`, { method: 'POST', credentials: 'include' })
    .then(async (r) => {
      if (!r.ok) return null;
      const data = await r.json() as { token: string };
      return data.token;
    })
    .catch(() => null)
    .finally(() => { refreshPromise = null; });
  return refreshPromise;
}

async function request<T>(
  path: string,
  token: string | null,
  options?: RequestInit,
  retry = true,
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });

  if (res.status === 401 && retry) {
    const newToken = await tryRefreshToken();
    if (newToken) return request<T>(path, newToken, options, false);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((body as { error?: string }).error ?? 'Request failed');
  }

  return res.json() as Promise<T>;
}

async function upload<T>(path: string, token: string, file: File): Promise<T> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((body as { error?: string }).error ?? 'Upload failed');
  }
  return res.json() as Promise<T>;
}

export const api = {
  // ─── Auth ────────────────────────────────────────────────────────────────
  login: (email: string, password: string) =>
    request<{ token: string; role: string; email: string }>('/auth/login', null, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  refresh: () => tryRefreshToken(),

  logout: () =>
    request<{ success: boolean }>('/auth/logout', null, { method: 'POST' }),

  register: (token: string, email: string, password: string, role: string) =>
    request<User>('/auth/register', token, {
      method: 'POST',
      body: JSON.stringify({ email, password, role }),
    }),

  listUsers: (token: string) =>
    request<User[]>('/auth/users', token),

  updateApiKeys: (token: string, keys: { openai?: string; groq?: string; elevenlabs?: string }) =>
    request<{ success: boolean }>('/auth/me/api-keys', token, {
      method: 'PUT',
      body: JSON.stringify(keys),
    }),

  // ─── Sessions ────────────────────────────────────────────────────────────
  getSessions: (token: string, page = 1) =>
    request<{ sessions: Session[]; total: number; page: number }>(`/admin/sessions?page=${page}`, token),

  getSession: (token: string, sessionId: string) =>
    request<{ messages: Message[] }>(`/admin/sessions/${sessionId}`, token),

  // ─── Stats ───────────────────────────────────────────────────────────────
  getStats: (token: string) =>
    request<DashboardStats>('/admin/stats', token),

  // ─── Agent Configs ───────────────────────────────────────────────────────
  getConfig: (token: string) =>
    request<AgentConfig>('/admin/config', token),

  updateConfig: (token: string, data: Partial<AgentConfig>) =>
    request<AgentConfig>('/admin/config', token, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  listConfigs: (token: string) =>
    request<AgentConfig[]>('/admin/configs', token),

  createConfig: (token: string, data: Partial<AgentConfig>) =>
    request<AgentConfig>('/admin/configs', token, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateConfigById: (token: string, id: string, data: Partial<AgentConfig>) =>
    request<AgentConfig>(`/admin/configs/${id}`, token, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteConfig: (token: string, id: string) =>
    request<{ success: boolean }>(`/admin/configs/${id}`, token, { method: 'DELETE' }),

  activateConfig: (token: string, id: string) =>
    request<AgentConfig>(`/admin/configs/${id}/activate`, token, { method: 'POST' }),

  // ─── Voices ──────────────────────────────────────────────────────────────
  getVoices: (token: string) =>
    request<ElevenLabsVoice[]>('/admin/voices', token),

  // ─── Knowledge Base ──────────────────────────────────────────────────────
  getKnowledgeDocs: (token: string) =>
    request<KnowledgeDoc[]>('/admin/knowledge', token),

  uploadKnowledgeDoc: (token: string, file: File) =>
    upload<{ docId: string; filename: string }>('/admin/knowledge', token, file),

  deleteKnowledgeDoc: (token: string, docId: string) =>
    request<{ success: boolean }>(`/admin/knowledge/${docId}`, token, { method: 'DELETE' }),
};
