package com.soquay.modules.payment.dto.response;

import java.math.BigDecimal;
import java.util.List;

public record CombinationMatchResponse(
        BigDecimal targetAmount,
        String matchType,
        int candidateCount,
        List<CombinationCandidate> candidates
) {
    public record CombinationCandidate(
            int totalQuantity,
            BigDecimal totalAmount,
            String summaryLabel,
            List<CandidateItem> items
    ) {
    }

    public record CandidateItem(
            Long productId,
            String sku,
            String name,
            String productType,
            String unitName,
            int quantity,
            BigDecimal unitPrice,
            BigDecimal lineTotal
    ) {
    }
}
