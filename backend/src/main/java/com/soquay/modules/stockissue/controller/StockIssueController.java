package com.soquay.modules.stockissue.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.common.dto.PageResponse;
import com.soquay.modules.stockissue.dto.request.StockIssueCreateRequest;
import com.soquay.modules.stockissue.dto.response.StockIssueResponse;
import com.soquay.modules.stockissue.enums.StockIssueStatus;
import com.soquay.modules.stockissue.enums.StockIssueType;
import com.soquay.modules.stockissue.service.StockIssueService;
import com.soquay.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Stock Issues", description = "Quản lý phiếu xuất kho thủ công, hao hụt & nội bộ (T05)")
@RestController
@RequestMapping("/api/v1/stock-issues")
@RequiredArgsConstructor
public class StockIssueController {

    private final StockIssueService stockIssueService;

    @Operation(summary = "Danh sách phiếu xuất kho")
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<StockIssueResponse>>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) StockIssueStatus status,
            @RequestParam(required = false) StockIssueType issueType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách phiếu xuất kho thành công",
                stockIssueService.listIssues(principal.getId(), q, status, issueType, page, size)));
    }

    @Operation(summary = "Chi tiết phiếu xuất kho")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<StockIssueResponse>> getById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy chi tiết phiếu xuất kho thành công",
                stockIssueService.getIssue(principal.getId(), id)));
    }

    @Operation(summary = "Tạo phiếu xuất kho nháp (DRAFT)")
    @PostMapping
    public ResponseEntity<ApiResponse<StockIssueResponse>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StockIssueCreateRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(
                "Tạo phiếu xuất kho nháp thành công",
                stockIssueService.createIssue(principal.getId(), request)));
    }

    @Operation(summary = "Xác nhận xuất kho: trừ tồn kho nguyên tử & ghi sổ cái STOCK_OUT")
    @PostMapping("/{id}/confirm")
    public ResponseEntity<ApiResponse<StockIssueResponse>> confirm(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Xác nhận xuất kho thành công",
                stockIssueService.confirmIssue(principal.getId(), id)));
    }

    @Operation(summary = "Hủy phiếu xuất kho nháp")
    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<StockIssueResponse>> cancel(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Đã hủy phiếu xuất kho nháp",
                stockIssueService.cancelIssue(principal.getId(), id)));
    }
}
