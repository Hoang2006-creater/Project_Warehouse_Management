package com.soquay.modules.order.dto.request;

import com.soquay.modules.order.enums.OrderPaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record CreateOrderRequest(
        @Size(max = 150, message = "Tên khách hàng không vượt quá 150 ký tự")
        String customerName,

        @Size(max = 20, message = "Số điện thoại khách hàng không vượt quá 20 ký tự")
        String customerPhone,

        @DecimalMin(value = "0", message = "Giảm giá không được âm")
        BigDecimal discountAmount,

        OrderPaymentMethod paymentMethod,

        @Size(max = 5000, message = "Ghi chú không vượt quá 5000 ký tự")
        String note,

        @Valid
        @NotEmpty(message = "Giỏ hàng phải có ít nhất một sản phẩm")
        List<OrderItemRequest> items
) {
}
