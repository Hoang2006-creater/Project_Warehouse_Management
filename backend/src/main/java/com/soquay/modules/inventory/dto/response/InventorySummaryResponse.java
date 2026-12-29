package com.soquay.modules.inventory.dto.response;

import java.math.BigDecimal;

public record InventorySummaryResponse(
        long totalItems,
        long directSaleProductCount,
        long ingredientCount,
        BigDecimal totalInventoryValue,
        long lowStockCount,
        long outOfStockCount
) {
}
