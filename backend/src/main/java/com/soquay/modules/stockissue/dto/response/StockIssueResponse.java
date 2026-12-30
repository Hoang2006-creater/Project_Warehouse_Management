package com.soquay.modules.stockissue.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record StockIssueResponse(
        Long id,
        Long storeId,
        String issueCode,
        String issueType,
        BigDecimal totalCost,
        int itemCount,
        String note,
        String status,
        Long createdById,
        String createdByName,
        Instant issuedAt,
        Instant confirmedAt,
        Instant createdAt,
        Instant updatedAt,
        List<StockIssueItemResponse> items
) {
}
