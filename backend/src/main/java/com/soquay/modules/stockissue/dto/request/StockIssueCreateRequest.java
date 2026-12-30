package com.soquay.modules.stockissue.dto.request;

import com.soquay.modules.stockissue.enums.StockIssueType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public record StockIssueCreateRequest(
        StockIssueType issueType,
        Instant issuedAt,

        @Size(max = 5000, message = "Ghi chú không vượt quá 5000 ký tự")
        String note,

        @Valid
        @NotEmpty(message = "Phiếu xuất kho phải có ít nhất một mặt hàng")
        List<StockIssueItemRequest> items
) {
}
