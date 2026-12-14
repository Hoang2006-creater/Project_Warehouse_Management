import { useEffect, useRef } from 'react';
import { authApi } from '@/features/auth/api/authApi';
import { useAuthStore } from '@/features/auth/store/authStore';

/**
 * Restores authenticated session from the HttpOnly Refresh Token cookie
 * once on application boot so page reloads preserve valid sessions.
 */
export function useSessionRestore() {
  const isAuthInitialized = useAuthStore((s) => s.isAuthInitialized);
  const setSession = useAuthStore((s) => s.setSession);
  const clearSession = useAuthStore((s) => s.clearSession);
  const startedRef = useRef(false);

  useEffect(() => {
    if (isAuthInitialized || startedRef.current) {
      return;
    }
    startedRef.current = true;

    let active = true;
    authApi
      .refresh()
      .then((res) => {
        if (!active) return;
        if (res.data?.accessToken && res.data.user) {
          setSession(res.data.accessToken, res.data.user);
        } else {
          clearSession();
        }
      })
      .catch(() => {
        if (!active) return;
        clearSession();
      });

    return () => {
      active = false;
    };
  }, [isAuthInitialized, setSession, clearSession]);

  return { isAuthInitialized };
}
