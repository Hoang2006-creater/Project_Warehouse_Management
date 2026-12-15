import axios from 'axios';
import { useAuthStore } from '@/features/auth/store/authStore';

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api';
const normalizedBaseUrl = rawBaseUrl.endsWith('/') ? rawBaseUrl.slice(0, -1) : rawBaseUrl;

export const axiosClient = axios.create({
  baseURL: normalizedBaseUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
  timeout: 15_000,
});

const AUTH_NO_REFRESH_PATHS = [
  '/v1/auth/login',
  '/v1/auth/register',
  '/v1/auth/google',
  '/v1/auth/google/nonce',
  '/v1/auth/google/link',
  '/v1/auth/refresh',
  '/v1/auth/logout',
];

let isRefreshing = false;
let failedQueue = [];

function processQueue(error, newToken) {
  failedQueue.forEach((item) => {
    if (error || !newToken) {
      item.reject(error);
    } else {
      item.resolve(newToken);
    }
  });
  failedQueue = [];
}

/**
 * Cancels any queued 401 retry promises when the user logs out so
 * stale requests cannot attempt to restore a revoked session.
 */
export function cancelPendingRefreshQueue() {
  processQueue(new Error('Phiên đăng nhập đã được đăng xuất'), null);
}

function shouldSkipRefresh(url) {
  if (!url) return false;
  return AUTH_NO_REFRESH_PATHS.some((path) => url.includes(path));
}

axiosClient.interceptors.request.use(
  (config) => {
    const { accessToken, isLoggingOut } = useAuthStore.getState();
    if (accessToken && !isLoggingOut && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const authState = useAuthStore.getState();

    if (
      !originalRequest ||
      error.response?.status !== 401 ||
      originalRequest._retry ||
      authState.isLoggingOut ||
      shouldSkipRefresh(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((newToken) => {
        if (useAuthStore.getState().isLoggingOut) {
          return Promise.reject(error);
        }
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return axiosClient(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;
    const epochBeforeRefresh = authState.sessionEpoch;

    try {
      const refreshResponse = await axios.post(
        `${normalizedBaseUrl}/v1/auth/refresh`,
        {},
        {
          withCredentials: true,
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
        }
      );

      const latestState = useAuthStore.getState();
      if (latestState.isLoggingOut || latestState.sessionEpoch !== epochBeforeRefresh) {
        const cancelledErr = new Error('Phiên đăng nhập đã thay đổi');
        processQueue(cancelledErr, null);
        return Promise.reject(cancelledErr);
      }

      const authData = refreshResponse.data?.data;
      if (!authData?.accessToken || !authData.user) {
        throw new Error('Không thể làm mới phiên đăng nhập');
      }

      latestState.setSession(authData.accessToken, authData.user, epochBeforeRefresh);
      processQueue(null, authData.accessToken);

      originalRequest.headers.Authorization = `Bearer ${authData.accessToken}`;
      return axiosClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      const latestState = useAuthStore.getState();
      if (!latestState.isLoggingOut && latestState.sessionEpoch === epochBeforeRefresh) {
        latestState.clearSession(epochBeforeRefresh);
      }
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default axiosClient;
