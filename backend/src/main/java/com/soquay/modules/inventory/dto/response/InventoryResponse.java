package com.soquay.modules.inventory.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

public record InventoryResponse(
        Long id,
        Long storeId,
        String itemType,
        Long productId,
        Long ingredientId,
        String itemCode,
        String itemName,
        String categoryName,
        String imageUrl,
        Long unitId,
        String unitCode,
        String unitName,
        String unitSymbol,
        String unitType,
        BigDecimal quantity,
        BigDecimal minimumStock,
        BigDecimal averageCost,
        BigDecimal totalValue,
        String stockStatus,
        Instant updatedAt
) {
}
