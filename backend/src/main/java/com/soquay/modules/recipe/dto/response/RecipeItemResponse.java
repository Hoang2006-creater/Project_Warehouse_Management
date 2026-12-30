package com.soquay.modules.recipe.dto.response;

import java.math.BigDecimal;

public record RecipeItemResponse(
        Long id,
        Long ingredientId,
        String ingredientCode,
        String ingredientName,
        Long unitId,
        String unitCode,
        String unitName,
        Long baseUnitId,
        String baseUnitCode,
        String baseUnitName,
        BigDecimal quantity,
        BigDecimal conversionFactor,
        BigDecimal baseQuantity,
        BigDecimal ingredientAverageCost,
        BigDecimal ingredientCurrentStock,
        BigDecimal lineCost,
        String note
) {
}
