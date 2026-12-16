import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/authStore';
import { ONBOARDING_QUERY_KEY } from '@/features/onboarding/hooks/useOnboarding';
import { productApi } from '../api/productApi';
import { unitApi } from '../api/unitApi';

export function useProductsQuery(params) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['products', params],
    queryFn: async () => {
      const res = await productApi.list(params);
      return res.data;
    },
    enabled: isAuthenticated && !isLoggingOut,
    placeholderData: (prev) => prev,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}

export function useProductDetailQuery(productId) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: ['products', 'detail', productId],
    queryFn: async () => {
      const res = await productApi.getById(productId);
      return res.data;
    },
    enabled: isAuthenticated && Boolean(productId),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}

export function useSamePriceProductsQuery(amount, excludeProductId) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const validAmount = typeof amount === 'number' && !Number.isNaN(amount) && amount > 0;

  return useQuery({
    queryKey: ['products', 'by-price', amount, excludeProductId ?? null],
    queryFn: async () => {
      const res = await productApi.findByPrice(amount, excludeProductId);
      return res.data ?? [];
    },
    enabled: isAuthenticated && validAmount,
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  });
}

export function useUnitsQuery() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: ['units'],
    queryFn: async () => {
      const res = await unitApi.list();
      return res.data ?? [];
    },
    enabled: isAuthenticated,
    staleTime: 15 * 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => productApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
    },
  });
}

export function useUpdateProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => productApi.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

export function useUpdateProductPriceMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, sellingPrice }) => productApi.updatePrice(id, sellingPrice),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useUpdateProductStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => productApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useDeleteProductMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => productApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ONBOARDING_QUERY_KEY });
    },
  });
}
