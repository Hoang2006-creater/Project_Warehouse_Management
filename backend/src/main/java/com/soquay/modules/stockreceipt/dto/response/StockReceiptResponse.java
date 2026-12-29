package com.soquay.modules.stockreceipt.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record StockReceiptResponse(
        Long id,
        Long storeId,
        String receiptCode,
        String supplierName,
        String supplierPhone,
        String supplierInvoiceNumber,
        BigDecimal subtotal,
        BigDecimal discountAmount,
        BigDecimal totalAmount,
        String paymentMethod,
        int itemCount,
        String note,
        String status,
        Long createdById,
        String createdByName,
        Instant receivedAt,
        Instant confirmedAt,
        Instant createdAt,
        Instant updatedAt,
        List<StockReceiptItemResponse> items
) {
}
