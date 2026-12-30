package com.soquay.modules.stockissue.dto.response;

import java.math.BigDecimal;

public record StockIssueItemResponse(
        Long id,
        String itemType,
        Long productId,
        Long ingredientId,
        String itemNameSnapshot,
        Long unitId,
        String unitNameSnapshot,
        Long baseUnitId,
        String baseUnitNameSnapshot,
        BigDecimal quantity,
        BigDecimal conversionFactor,
        BigDecimal baseQuantity,
        BigDecimal unitCost,
        BigDecimal totalCost,
        BigDecimal previousQuantity,
        BigDecimal newQuantity
) {
}
