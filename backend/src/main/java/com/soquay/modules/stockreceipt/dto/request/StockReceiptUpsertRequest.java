package com.soquay.modules.stockreceipt.dto.request;

import com.soquay.modules.stockreceipt.enums.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record StockReceiptUpsertRequest(
        @Size(max = 200, message = "Tên nhà cung cấp không vượt quá 200 ký tự")
        String supplierName,

        @Size(max = 20, message = "Số điện thoại nhà cung cấp không vượt quá 20 ký tự")
        String supplierPhone,

        @Size(max = 100, message = "Số hóa đơn nhà cung cấp không vượt quá 100 ký tự")
        String supplierInvoiceNumber,

        Instant receivedAt,

        @DecimalMin(value = "0", message = "Chiết khấu không được âm")
        BigDecimal discountAmount,

        PaymentMethod paymentMethod,

        @Size(max = 100, message = "Idempotency key không vượt quá 100 ký tự")
        String idempotencyKey,

        @Size(max = 5000, message = "Ghi chú không vượt quá 5000 ký tự")
        String note,

        @Valid
        @NotEmpty(message = "Phiếu nhập kho phải có ít nhất một mặt hàng")
        List<StockReceiptItemRequest> items
) {
    /** Convenience 5-arg constructor for backward compatibility with existing callers/tests. */
    public StockReceiptUpsertRequest(
            String supplierName,
            String supplierPhone,
            Instant receivedAt,
            String note,
            List<StockReceiptItemRequest> items
    ) {
        this(supplierName, supplierPhone, null, receivedAt, BigDecimal.ZERO, PaymentMethod.CASH, null, note, items);
    }
}
