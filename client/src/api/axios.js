import axios from 'axios';

const defaultApiUrl = import.meta.env.PROD ? '/api' : 'http://localhost:5000/api';
const defaultSocketUrl = import.meta.env.PROD
  ? typeof window !== 'undefined'
    ? window.location.origin
    : ''
  : 'http://localhost:5000';

export const API_URL = import.meta.env.VITE_API_URL || defaultApiUrl;
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || defaultSocketUrl;

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sahulat_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Resolve relative /uploads paths against the backend origin while keeping absolute URLs intact.
 */
export function resolveAssetUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${SOCKET_URL}${url.startsWith('/') ? url : `/${url}`}`;
}

export default api;
