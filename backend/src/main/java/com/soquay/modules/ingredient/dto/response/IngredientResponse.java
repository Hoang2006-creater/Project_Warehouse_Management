package com.soquay.modules.ingredient.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

public record IngredientResponse(
        Long id,
        Long storeId,
        String code,
        String name,
        String description,
        String imageUrl,
        Long unitId,
        String unitCode,
        String unitName,
        String unitSymbol,
        String unitType,
        BigDecimal minimumStock,
        BigDecimal currentQuantity,
        BigDecimal averageCost,
        BigDecimal totalValue,
        String stockStatus,
        Long inventoryId,
        boolean hasReceiptHistory,
        String status,
        Instant createdAt,
        Instant updatedAt
) {
}
