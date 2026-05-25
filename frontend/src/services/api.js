import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://127.0.0.1:5000/api' : '/api');

const TOKEN_KEY = 'ip_intel_access_token';

export const setAccessToken = (token) => {
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.removeItem(TOKEN_KEY);
};

export const getAccessToken = () => sessionStorage.getItem(TOKEN_KEY);

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

const getGuestClientId = () => {
  const key = 'guest_client_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = `g_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(key, id);
  }
  return id;
};

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (typeof window !== 'undefined') {
    config.headers['X-Guest-Id'] = getGuestClientId();
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const isAuthRoute = original?.url?.includes('/auth/');

    if (
      error.response?.status === 401 &&
      !original._retry &&
      !isAuthRoute &&
      getAccessToken()
    ) {
      original._retry = true;
      try {
        const refreshRes = await api.post('/auth/refresh');
        const data = unwrap(refreshRes);
        if (data?.accessToken) setAccessToken(data.accessToken);
        return api(original);
      } catch {
        setAccessToken(null);
      }
    }
    return Promise.reject(error);
  }
);

export const unwrap = (response) => {
  if (response?.data?.success !== undefined) {
    return response.data.data ?? response.data;
  }
  return response?.data;
};

export const getApiError = (error, fallback = 'Request failed') => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.message) return error.message;
  return fallback;
};

export const fetchIpIntelligence = async (ip = '', options = {}) => {
  const path = ip ? `/ip/${encodeURIComponent(ip)}` : '/ip';
  const params = options.includeAi ? { includeAi: 'true' } : {};
  const response = await api.get(path, { params });
  return { success: true, data: unwrap(response) };
};

export const analyzeIpFull = async (ip) => {
  const response = await api.post('/ip/analyze', { ip });
  return { success: true, data: unwrap(response) };
};

export const resolveDomain = async (domain) => {
  const response = await api.get(`/domain/${encodeURIComponent(domain)}`);
  const data = unwrap(response);
  return { success: true, data: data?.data ?? data };
};

export const fetchWhois = async (domain) => {
  const response = await api.get(`/whois/${encodeURIComponent(domain)}`);
  return { success: true, data: unwrap(response) };
};

export const fetchDns = async (domain) => {
  const response = await api.get(`/dns/${encodeURIComponent(domain)}`);
  return { success: true, data: unwrap(response) };
};

export const fetchAiSummary = async (ip, intelData) => {
  const response = await api.post('/ai/summary', { ip, data: intelData });
  return unwrap(response);
};

export const sendChatMessage = async (message, history, contextData) => {
  const response = await api.post('/chat', { message, history, contextData });
  const data = unwrap(response);
  const text = data?.text ?? data?.message ?? (typeof data === 'string' ? data : '');
  return {
    text,
    fallback: data?.fallback === true,
    reason: data?.reason ?? null,
  };
};

export const authRegister = async (payload) => {
  const response = await api.post('/auth/register', payload);
  const data = unwrap(response);
  if (data?.accessToken) setAccessToken(data.accessToken);
  return data;
};

export const authLogin = async (payload) => {
  const response = await api.post('/auth/login', payload);
  const data = unwrap(response);
  if (data?.accessToken) setAccessToken(data.accessToken);
  return data;
};

export const authLogout = async () => {
  try {
    await api.post('/auth/logout');
  } finally {
    setAccessToken(null);
  }
};

export const authMe = async () => {
  const response = await api.get('/auth/me');
  return unwrap(response);
};

export const saveReport = (payload) =>
  api.post('/reports/save', payload).then((r) => unwrap(r));

export const getReports = () => api.get('/reports').then((r) => unwrap(r));

export const getUserHistory = () => api.get('/user/history').then((r) => unwrap(r));

export const getUserAnalytics = () => api.get('/user/analytics').then((r) => unwrap(r));

export const toggleFavoriteIp = (ip) =>
  api.post('/user/favorites', { ip }).then((r) => unwrap(r));

export const exportReportPdf = async (reportData) => {
  const response = await api.post('/reports/export/pdf', reportData, {
    responseType: 'blob',
  });
  return response.data;
};

export const fetchAnalytics = () => api.get('/analytics/dashboard').then((r) => unwrap(r));

export default api;
