package com.soquay.modules.payment.dto.response;

import com.soquay.common.dto.PageResponse;

public record BankTransactionListResponse(
        PageResponse<BankTransactionResponse> page,
        long pendingCount,
        long confirmedCount,
        long ignoredCount
) {
}
