package com.soquay.modules.payment.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

public record BankTransactionResponse(
        Long id,
        Long storeId,
        String transactionCode,
        String bankCode,
        String accountNumber,
        BigDecimal amount,
        String transferContent,
        String senderName,
        String source,
        String matchStatus,
        Long matchedOrderId,
        String matchedOrderCode,
        String confirmedByName,
        Instant transactionAt,
        Instant confirmedAt,
        Instant createdAt
) {
}
