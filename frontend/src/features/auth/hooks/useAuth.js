import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelPendingRefreshQueue } from '@/services/axiosClient';
import { authApi } from '../api/authApi';
import { disableGoogleAutoSelect } from '../services/googleIdentityService';
import { useAuthStore } from '../store/authStore';

export function useLoginMutation() {
  const setSession = useAuthStore((s) => s.setSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => authApi.login(payload),
    onSuccess: (res) => {
      if (res.data?.accessToken && res.data.user) {
        setSession(res.data.accessToken, res.data.user);
        queryClient.setQueryData(['auth', 'me'], res.data.user);
      }
    },
  });
}

export function useGoogleLoginMutation() {
  const setSession = useAuthStore((s) => s.setSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => authApi.googleLogin(payload),
    onSuccess: (res) => {
      if (res.data?.accessToken && res.data.user) {
        setSession(res.data.accessToken, res.data.user);
        queryClient.setQueryData(['auth', 'me'], res.data.user);
      }
    },
  });
}

export function useGoogleLinkMutation() {
  const setSession = useAuthStore((s) => s.setSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => authApi.googleLink(payload),
    onSuccess: (res) => {
      if (res.data?.accessToken && res.data.user) {
        setSession(res.data.accessToken, res.data.user);
        queryClient.setQueryData(['auth', 'me'], res.data.user);
      }
    },
  });
}

export function useRegisterMutation() {
  return useMutation({
    mutationFn: (payload) => authApi.register(payload),
  });
}

export function useLogoutMutation() {
  const beginLogout = useAuthStore((s) => s.beginLogout);
  const finishLogout = useAuthStore((s) => s.finishLogout);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      // Prevent Google One Tap / auto-select from immediately signing the user back in
      disableGoogleAutoSelect();
      // Cancel in-flight queries and queued 401 refresh attempts before revoking session
      await queryClient.cancelQueries();
      cancelPendingRefreshQueue();
      beginLogout();
      queryClient.removeQueries();
      try {
        return await authApi.logout();
      } finally {
        finishLogout();
      }
    },
  });
}

export function useCurrentUserQuery() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);
  const setUser = useAuthStore((s) => s.setUser);

  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const epoch = useAuthStore.getState().sessionEpoch;
      const res = await authApi.me();
      if (res.data) {
        setUser(res.data, epoch);
      }
      return res.data;
    },
    enabled: isAuthenticated && !isLoggingOut,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
}
