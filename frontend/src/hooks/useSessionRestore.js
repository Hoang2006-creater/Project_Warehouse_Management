import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/features/auth/api/authApi';
import { useAuthStore } from '@/features/auth/store/authStore';

// Module-level deduplication so React StrictMode double-mount never triggers
// duplicate /api/v1/auth/refresh calls on application startup.
let inFlightRestorePromise = null;

/**
 * Restores authenticated session from the HttpOnly Refresh Token cookie
 * once on application boot so page reloads preserve valid sessions.
 */
export function useSessionRestore() {
  const queryClient = useQueryClient();
  const isAuthInitialized = useAuthStore((s) => s.isAuthInitialized);

  useEffect(() => {
    const state = useAuthStore.getState();
    if (state.isAuthInitialized || state.isLoggingOut) {
      return;
    }

    const epochAtStart = state.sessionEpoch;

    if (!inFlightRestorePromise) {
      inFlightRestorePromise = authApi
        .refresh()
        .then((res) => {
          const latest = useAuthStore.getState();
          if (latest.isLoggingOut || latest.sessionEpoch !== epochAtStart) {
            return;
          }
          if (res.data?.accessToken && res.data.user) {
            latest.setSession(res.data.accessToken, res.data.user, epochAtStart);
            queryClient.setQueryData(['auth', 'me'], res.data.user);
          } else {
            latest.clearSession(epochAtStart);
          }
        })
        .catch(() => {
          const latest = useAuthStore.getState();
          if (!latest.isLoggingOut && latest.sessionEpoch === epochAtStart) {
            latest.clearSession(epochAtStart);
          }
        })
        .finally(() => {
          inFlightRestorePromise = null;
        });
    }
  }, [isAuthInitialized, queryClient]);

  return { isAuthInitialized };
}
