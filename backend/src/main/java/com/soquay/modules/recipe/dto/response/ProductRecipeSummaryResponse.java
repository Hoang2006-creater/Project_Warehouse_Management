package com.soquay.modules.recipe.dto.response;

import java.math.BigDecimal;
import java.util.List;

public record ProductRecipeSummaryResponse(
        Long productId,
        String productSku,
        String productName,
        String categoryName,
        String unitName,
        String imageUrl,
        BigDecimal sellingPrice,
        String status,
        int ingredientCount,
        BigDecimal estimatedUnitCost,
        BigDecimal estimatedGrossProfit,
        BigDecimal estimatedMarginPercent,
        List<RecipeItemResponse> items
) {
}
