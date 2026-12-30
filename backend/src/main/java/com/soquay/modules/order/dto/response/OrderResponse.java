package com.soquay.modules.order.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        Long storeId,
        String orderCode,
        String orderSource,
        String customerName,
        String customerPhone,
        BigDecimal subtotal,
        BigDecimal discountAmount,
        BigDecimal totalAmount,
        BigDecimal totalCost,
        BigDecimal grossProfit,
        String paymentMethod,
        String paymentStatus,
        String status,
        int itemCount,
        String note,
        Long createdById,
        String createdByName,
        Instant orderedAt,
        Instant createdAt,
        List<OrderItemResponse> items
) {
}
