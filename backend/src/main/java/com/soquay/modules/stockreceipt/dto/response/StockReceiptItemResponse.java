package com.soquay.modules.stockreceipt.dto.response;

import java.math.BigDecimal;

public record StockReceiptItemResponse(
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
        BigDecimal unitPrice,
        BigDecimal baseUnitPrice,
        BigDecimal totalPrice,
        BigDecimal allocatedDiscount,
        BigDecimal netTotalPrice,
        BigDecimal previousQuantity,
        BigDecimal previousAverageCost,
        BigDecimal newQuantity,
        BigDecimal newAverageCost
) {
}
