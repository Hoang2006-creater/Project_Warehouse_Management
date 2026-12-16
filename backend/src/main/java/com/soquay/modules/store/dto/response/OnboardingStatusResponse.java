package com.soquay.modules.store.dto.response;

public record OnboardingStatusResponse(
        boolean hasStore,
        boolean onboardingCompleted,
        String currentStep,
        StoreResponse store,
        long categoryCount,
        long productCount
) {
}
