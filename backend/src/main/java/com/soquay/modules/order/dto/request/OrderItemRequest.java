package com.soquay.modules.order.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record OrderItemRequest(
        @NotNull(message = "Vui lòng chọn sản phẩm")
        Long productId,

        @NotNull(message = "Vui lòng nhập số lượng bán")
        @DecimalMin(value = "0.000001", message = "Số lượng bán phải lớn hơn 0")
        BigDecimal quantity
) {
}
