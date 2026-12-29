package com.soquay.modules.ingredient.dto.request;

import com.soquay.modules.ingredient.enums.IngredientStatus;
import jakarta.validation.constraints.NotNull;

public record IngredientStatusUpdateRequest(
        @NotNull(message = "Vui lòng chọn trạng thái nguyên liệu")
        IngredientStatus status
) {
}
