import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/authStore';
import { recipeApi } from '../api/recipeApi';

export function useRecipesQuery(q = '') {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ['recipes', 'list', q],
    queryFn: async () => {
      const res = await recipeApi.list(q);
      return res.data ?? [];
    },
    enabled: isAuthenticated && !isLoggingOut,
    staleTime: 20_000,
    refetchOnWindowFocus: false,
  });
}

export function useUpsertRecipeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, payload }) => recipeApi.upsert(productId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    },
  });
}

export function useDeleteRecipeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId) => recipeApi.remove(productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    },
  });
}
