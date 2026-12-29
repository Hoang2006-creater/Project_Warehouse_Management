package com.soquay.modules.inventory.dto.response;

import java.math.BigDecimal;

public record UnitConversionResponse(
        Long id,
        String itemType,
        Long productId,
        Long ingredientId,
        Long fromUnitId,
        String fromUnitCode,
        String fromUnitName,
        Long toUnitId,
        String toUnitCode,
        String toUnitName,
        BigDecimal conversionFactor
) {
}
