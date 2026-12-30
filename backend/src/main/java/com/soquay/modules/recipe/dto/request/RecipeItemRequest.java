package com.soquay.modules.recipe.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record RecipeItemRequest(
        @NotNull(message = "Vui lòng chọn nguyên liệu")
        Long ingredientId,

        @NotNull(message = "Vui lòng chọn đơn vị định lượng")
        Long unitId,

        @NotNull(message = "Vui lòng nhập định lượng nguyên liệu")
        @DecimalMin(value = "0.000001", message = "Định lượng nguyên liệu phải lớn hơn 0")
        BigDecimal quantity,

        @Size(max = 255, message = "Ghi chú không vượt quá 255 ký tự")
        String note
) {
}
