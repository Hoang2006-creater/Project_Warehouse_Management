package com.soquay.modules.ingredient.dto.request;

import com.soquay.modules.ingredient.enums.IngredientStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record IngredientUpsertRequest(
        @Size(max = 100, message = "Mã nguyên liệu không vượt quá 100 ký tự")
        String code,

        @NotBlank(message = "Vui lòng nhập tên nguyên liệu")
        @Size(min = 1, max = 200, message = "Tên nguyên liệu phải từ 1 đến 200 ký tự")
        String name,

        @NotNull(message = "Vui lòng chọn đơn vị tính")
        Long unitId,

        @DecimalMin(value = "0.00", message = "Ngưỡng tồn tối thiểu không được âm")
        BigDecimal minimumStock,

        IngredientStatus status,

        @Size(max = 500, message = "Đường dẫn ảnh không vượt quá 500 ký tự")
        String imageUrl,

        @Size(max = 5000, message = "Mô tả không vượt quá 5000 ký tự")
        String description
) {
}
