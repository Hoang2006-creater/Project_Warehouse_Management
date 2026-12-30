import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/authStore';
import { inventoryApi } from '../api/inventoryApi';

export function useInventoryListQuery(params = {}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['inventory', 'list', params],
    queryFn: async () => {
      const res = await inventoryApi.listInventory(params);
      return res.data;
    },
    enabled: isAuthenticated && !isLoggingOut,
    placeholderData: (prev) => prev,
    staleTime: 20_000,
    refetchOnWindowFocus: false,
  });
}

export function useInventorySummaryQuery() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['inventory', 'summary'],
    queryFn: async () => {
      const res = await inventoryApi.getSummary();
      return res.data;
    },
    enabled: isAuthenticated && !isLoggingOut,
    staleTime: 20_000,
    refetchOnWindowFocus: false,
  });
}

export function useLowStockQuery(limit = 10) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['inventory', 'low-stock', limit],
    queryFn: async () => {
      const res = await inventoryApi.getLowStock(limit);
      return res.data ?? [];
    },
    enabled: isAuthenticated && !isLoggingOut,
    staleTime: 20_000,
    refetchOnWindowFocus: false,
  });
}

export function useStockReceiptsQuery(params = {}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['stock-receipts', 'list', params],
    queryFn: async () => {
      const res = await inventoryApi.listReceipts(params);
      return res.data;
    },
    enabled: isAuthenticated && !isLoggingOut,
    placeholderData: (prev) => prev,
    staleTime: 20_000,
    refetchOnWindowFocus: false,
  });
}

export function useStockReceiptDetailQuery(id) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: ['stock-receipts', 'detail', id],
    queryFn: async () => {
      const res = await inventoryApi.getReceiptById(id);
      return res.data;
    },
    enabled: isAuthenticated && Boolean(id),
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  });
}

export function useInventoryMovementsQuery(params = {}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['inventory-movements', params],
    queryFn: async () => {
      const res = await inventoryApi.listMovements(params);
      return res.data;
    },
    enabled: isAuthenticated && !isLoggingOut,
    placeholderData: (prev) => prev,
    staleTime: 20_000,
    refetchOnWindowFocus: false,
  });
}

export function useCreateStockReceiptMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => inventoryApi.createReceipt(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-receipts'] });
    },
  });
}

export function useUpdateStockReceiptMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => inventoryApi.updateReceipt(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-receipts'] });
    },
  });
}

export function useConfirmStockReceiptMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => inventoryApi.confirmReceipt(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-receipts'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-movements'] });
    },
  });
}

export function useCancelStockReceiptMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => inventoryApi.cancelReceipt(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-receipts'] });
    },
  });
}

export function useUnitConversionsQuery() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['inventory', 'unit-conversions'],
    queryFn: async () => {
      const res = await inventoryApi.listUnitConversions();
      return res.data ?? [];
    },
    enabled: isAuthenticated && !isLoggingOut,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useUpsertUnitConversionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => inventoryApi.upsertUnitConversion(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory', 'unit-conversions'] });
    },
  });
}

export function useDeleteUnitConversionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => inventoryApi.deleteUnitConversion(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory', 'unit-conversions'] });
    },
  });
}

export function useStockIssuesQuery(params = {}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['stock-issues', 'list', params],
    queryFn: async () => {
      const res = await inventoryApi.listStockIssues(params);
      return res.data;
    },
    enabled: isAuthenticated && !isLoggingOut,
    placeholderData: (prev) => prev,
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  });
}

export function useCreateStockIssueMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => inventoryApi.createStockIssue(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-issues'] });
    },
  });
}

export function useConfirmStockIssueMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => inventoryApi.confirmStockIssue(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-issues'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-movements'] });
    },
  });
}

export function useCancelStockIssueMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => inventoryApi.cancelStockIssue(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-issues'] });
    },
  });
}
