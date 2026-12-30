package com.soquay.modules.order.dto.response;

import java.math.BigDecimal;

public record OrderItemResponse(
        Long id,
        Long productId,
        String productSkuSnapshot,
        String productNameSnapshot,
        String productTypeSnapshot,
        String unitNameSnapshot,
        BigDecimal quantity,
        BigDecimal sellingPriceSnapshot,
        BigDecimal unitCostSnapshot,
        BigDecimal lineTotal,
        BigDecimal lineCost,
        BigDecimal lineProfit
) {
}
