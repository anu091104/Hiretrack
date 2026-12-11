import axios from 'axios';

export const TOKEN_KEY = 'hiretrack-token';

// One configured axios instance used by every API call in the app.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 60000,
});

// Attach the JWT to every request automatically.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server says our session is invalid, let the AuthContext log the user out.
let onUnauthorized = () => {};
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/login') || error.config?.url?.startsWith('/auth/register');
    if (error.response?.status === 401 && !isAuthCall) onUnauthorized();
    return Promise.reject(error);
  },
);

/** Turns any axios error into a message a user can read. */
export function getErrorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'The server took too long to respond.';
  if (error.request && !error.response) return 'Cannot reach the server. Is the API running?';
  return error.message || 'Something went wrong';
}

/** Turns the API's validation details into { fieldName: message } for forms. */
export function getFieldErrors(error) {
  const details = error.response?.data?.details || [];
  return details.reduce((acc, d) => ({ ...acc, [d.field]: acc[d.field] || d.message }), {});
}

export default api;
