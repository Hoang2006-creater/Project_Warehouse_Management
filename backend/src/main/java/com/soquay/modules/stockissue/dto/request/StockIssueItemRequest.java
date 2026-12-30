package com.soquay.modules.stockissue.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record StockIssueItemRequest(
        Long productId,
        Long ingredientId,

        @NotNull(message = "Vui lòng chọn đơn vị xuất kho")
        Long unitId,

        @NotNull(message = "Vui lòng nhập số lượng xuất")
        @DecimalMin(value = "0.000001", message = "Số lượng xuất phải lớn hơn 0")
        BigDecimal quantity
) {
}
