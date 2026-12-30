package com.soquay.modules.payment.dto.request;

import com.soquay.modules.order.dto.request.OrderItemRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ConfirmBankTransactionRequest(
        @Valid
        @NotEmpty(message = "Vui lòng chọn ít nhất một sản phẩm để xác nhận giao dịch")
        List<OrderItemRequest> items,

        @Size(max = 500, message = "Ghi chú không vượt quá 500 ký tự")
        String note
) {
}
