package com.soquay.modules.inventory.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record UnitConversionRequest(
        Long productId,
        Long ingredientId,

        @NotNull(message = "Vui lòng chọn đơn vị nhập")
        Long fromUnitId,

        @NotNull(message = "Vui lòng nhập hệ số quy đổi")
        @DecimalMin(value = "0.000001", message = "Hệ số quy đổi phải lớn hơn 0")
        BigDecimal conversionFactor
) {
}
