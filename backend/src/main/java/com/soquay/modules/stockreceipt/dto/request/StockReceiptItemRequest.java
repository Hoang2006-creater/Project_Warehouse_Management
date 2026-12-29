package com.soquay.modules.stockreceipt.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record StockReceiptItemRequest(
        Long productId,
        Long ingredientId,

        @NotNull(message = "Vui lòng chọn đơn vị nhập")
        Long unitId,

        @NotNull(message = "Vui lòng nhập số lượng")
        @DecimalMin(value = "0.000001", message = "Số lượng nhập phải lớn hơn 0")
        BigDecimal quantity,

        @NotNull(message = "Vui lòng nhập đơn giá nhập")
        @DecimalMin(value = "0.00", message = "Đơn giá nhập không được âm")
        BigDecimal unitPrice
) {
}
