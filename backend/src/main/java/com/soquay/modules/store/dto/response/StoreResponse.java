package com.soquay.modules.store.dto.response;

import com.soquay.modules.businesstype.dto.response.BusinessTypeResponse;

import java.time.Instant;

public record StoreResponse(
        Long id,
        Long ownerId,
        String name,
        String description,
        String phone,
        String email,
        String address,
        String logoUrl,
        String currency,
        String timezone,
        String onboardingStep,
        boolean onboardingCompleted,
        String status,
        BusinessTypeResponse businessType,
        Instant createdAt,
        Instant updatedAt
) {
}
