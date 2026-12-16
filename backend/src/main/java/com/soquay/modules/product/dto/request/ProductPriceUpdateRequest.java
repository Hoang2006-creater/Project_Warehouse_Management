package com.soquay.modules.product.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record ProductPriceUpdateRequest(
        @NotNull(message = "Vui lòng nhập giá bán")
        @DecimalMin(value = "0.00", message = "Giá bán không được âm")
        @Digits(integer = 17, fraction = 2, message = "Giá bán không đúng định dạng số")
        BigDecimal sellingPrice
) {
}
