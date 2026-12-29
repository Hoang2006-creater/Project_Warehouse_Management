package com.soquay.modules.product.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

public record ProductResponse(
        Long id,
        Long storeId,
        Long categoryId,
        String categoryName,
        Long unitId,
        String unitCode,
        String unitName,
        String unitSymbol,
        String sku,
        String name,
        String description,
        String imageUrl,
        BigDecimal sellingPrice,
        BigDecimal minimumStock,
        String productType,
        String status,
        Instant createdAt,
        Instant updatedAt
) {
}
