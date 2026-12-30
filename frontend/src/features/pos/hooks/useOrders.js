import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/authStore';
import { orderApi } from '../api/orderApi';

export function useOrdersQuery(params = {}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['orders', 'list', params],
    queryFn: async () => {
      const res = await orderApi.list(params);
      return res.data;
    },
    enabled: isAuthenticated && !isLoggingOut,
    placeholderData: (prev) => prev,
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  });
}

export function useOrderDetailQuery(id) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['orders', 'detail', id],
    queryFn: async () => {
      const res = await orderApi.getById(id);
      return res.data;
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  });
}

export function useOrderSummaryQuery() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['orders', 'summary'],
    queryFn: async () => {
      const res = await orderApi.getSummary();
      return res.data;
    },
    enabled: isAuthenticated && !isLoggingOut,
    staleTime: 20_000,
    refetchOnWindowFocus: false,
  });
}

export function useCreateOrderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => orderApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-movements'] });
    },
  });
}
