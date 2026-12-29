package com.soquay.modules.ingredient.dto.response;

import com.soquay.common.dto.PageResponse;

public record IngredientListResponse(
        PageResponse<IngredientResponse> page,
        long totalIngredients,
        long activeIngredients,
        long lowStockIngredients,
        long outOfStockIngredients
) {
}
