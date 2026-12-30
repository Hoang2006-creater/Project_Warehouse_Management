package com.soquay.modules.payment.dto.response;

import java.time.Instant;

public record QrConfigResponse(
        Long id,
        Long storeId,
        String storeName,
        String bankCode,
        String bankName,
        String accountNumber,
        String accountHolder,
        String qrTemplate,
        String defaultDescription,
        boolean active,
        String qrImageUrl,
        Instant updatedAt
) {
}
