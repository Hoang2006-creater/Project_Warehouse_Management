package com.soquay.modules.payment.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

public record SimulateTransactionRequest(
        @NotNull(message = "Vui lòng nhập số tiền giao dịch")
        @DecimalMin(value = "1", message = "Số tiền giao dịch phải lớn hơn 0")
        BigDecimal amount,

        @Size(max = 500, message = "Nội dung chuyển khoản không vượt quá 500 ký tự")
        String transferContent,

        @Size(max = 150, message = "Tên người chuyển không vượt quá 150 ký tự")
        String senderName,

        Instant transactionAt
) {
}
