package com.soquay.modules.category.dto.response;

import java.time.Instant;

public record CategoryResponse(
        Long id,
        Long storeId,
        String name,
        String description,
        String imageUrl,
        Integer sortOrder,
        String status,
        long productCount,
        Instant createdAt,
        Instant updatedAt
) {
}
