package com.soquay.modules.order.dto.response;

import java.math.BigDecimal;

public record OrderSummaryResponse(
        long todayOrderCount,
        BigDecimal todayRevenue,
        BigDecimal todayCost,
        BigDecimal todayGrossProfit,
        long totalOrderCount,
        BigDecimal totalRevenue,
        BigDecimal totalGrossProfit
) {
}
