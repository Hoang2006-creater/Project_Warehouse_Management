import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/authStore';
import { paymentApi } from '../api/paymentApi';

export function useQrConfigQuery() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['payments', 'qr-config'],
    queryFn: async () => {
      const res = await paymentApi.getQrConfig();
      return res.data;
    },
    enabled: isAuthenticated && !isLoggingOut,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}

export function useUpsertQrConfigMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => paymentApi.upsertQrConfig(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments', 'qr-config'] });
    },
  });
}

export function useBankTransactionsQuery(params = {}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['payments', 'transactions', params],
    queryFn: async () => {
      const res = await paymentApi.listTransactions(params);
      return res.data;
    },
    enabled: isAuthenticated && !isLoggingOut,
    placeholderData: (prev) => prev,
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });
}

export function useSimulateTransactionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => paymentApi.simulateTransaction(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments', 'transactions'] });
    },
  });
}

export function useTransactionSuggestionsQuery(transactionId) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['payments', 'suggestions', transactionId],
    queryFn: async () => {
      const res = await paymentApi.getSuggestions(transactionId);
      return res.data;
    },
    enabled: isAuthenticated && Boolean(transactionId),
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });
}

export function useConfirmTransactionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ transactionId, payload }) =>
      paymentApi.confirmTransaction(transactionId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments', 'transactions'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-movements'] });
    },
  });
}

export function useIgnoreTransactionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (transactionId) => paymentApi.ignoreTransaction(transactionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments', 'transactions'] });
    },
  });
}
