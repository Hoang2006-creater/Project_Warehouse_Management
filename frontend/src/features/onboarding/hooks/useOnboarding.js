import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/store/authStore';
import { onboardingApi } from '../api/onboardingApi';

export const ONBOARDING_QUERY_KEY = ['onboarding', 'status'];
export const BUSINESS_TYPES_QUERY_KEY = ['business-types'];

export function useOnboardingStatusQuery() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  return useQuery({
    queryKey: ONBOARDING_QUERY_KEY,
    queryFn: async () => {
      const res = await onboardingApi.getStatus();
      return res.data;
    },
    enabled: isAuthenticated && !isLoggingOut,
    staleTime: 2 * 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useBusinessTypesQuery() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: BUSINESS_TYPES_QUERY_KEY,
    queryFn: async () => {
      const res = await onboardingApi.getBusinessTypes();
      return res.data ?? [];
    },
    enabled: isAuthenticated,
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useSuggestedCategoriesQuery(businessTypeId) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: ['business-types', businessTypeId, 'suggested-categories'],
    queryFn: async () => {
      const res = await onboardingApi.getSuggestedCategories(businessTypeId);
      return res.data ?? [];
    },
    enabled: isAuthenticated && Boolean(businessTypeId),
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useSaveOnboardingStoreMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => onboardingApi.saveStore(payload),
    onSuccess: (res) => {
      if (res.data) {
        queryClient.setQueryData(ONBOARDING_QUERY_KEY, res.data);
      }
    },
  });
}

export function useSaveOnboardingBusinessTypeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => onboardingApi.saveBusinessType(payload),
    onSuccess: (res) => {
      if (res.data) {
        queryClient.setQueryData(ONBOARDING_QUERY_KEY, res.data);
      }
    },
  });
}

export function useSaveOnboardingCategoriesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => onboardingApi.saveCategories(payload),
    onSuccess: (res) => {
      if (res.data) {
        queryClient.setQueryData(ONBOARDING_QUERY_KEY, res.data);
      }
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

export function useCompleteOnboardingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => onboardingApi.complete(),
    onSuccess: (res) => {
      if (res.data) {
        queryClient.setQueryData(ONBOARDING_QUERY_KEY, res.data);
      }
    },
  });
}
