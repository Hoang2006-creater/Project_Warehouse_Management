package com.soquay.modules.stockreceipt.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.common.dto.PageResponse;
import com.soquay.modules.stockreceipt.dto.request.StockReceiptUpsertRequest;
import com.soquay.modules.stockreceipt.dto.response.StockReceiptResponse;
import com.soquay.modules.stockreceipt.enums.StockReceiptStatus;
import com.soquay.modules.stockreceipt.service.StockReceiptService;
import com.soquay.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@Tag(name = "Stock Receipts", description = "Quản lý phiếu nhập kho (nháp, xác nhận cộng tồn & giá vốn, hủy)")
@RestController
@RequestMapping("/api/v1/stock-receipts")
@RequiredArgsConstructor
public class StockReceiptController {

    private final StockReceiptService stockReceiptService;

    @Operation(summary = "Danh sách phiếu nhập kho có tìm kiếm, lọc trạng thái, ngày và phân trang")
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<StockReceiptResponse>>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) StockReceiptStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách phiếu nhập kho thành công",
                stockReceiptService.listReceipts(principal.getId(), q, status, fromDate, toDate, page, size)));
    }

    @Operation(summary = "Xem chi tiết phiếu nhập kho kèm danh sách mặt hàng")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<StockReceiptResponse>> getById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy chi tiết phiếu nhập kho thành công",
                stockReceiptService.getReceipt(principal.getId(), id)));
    }

    @Operation(summary = "Tạo phiếu nhập kho nháp (DRAFT), Backend tự tính lại thành tiền & tổng tiền")
    @PostMapping
    public ResponseEntity<ApiResponse<StockReceiptResponse>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StockReceiptUpsertRequest request
    ) {
        StockReceiptResponse created = stockReceiptService.createReceipt(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo phiếu nhập kho nháp thành công", created));
    }

    @Operation(summary = "Chỉnh sửa phiếu nhập kho ở trạng thái DRAFT")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<StockReceiptResponse>> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody StockReceiptUpsertRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Cập nhật phiếu nhập kho thành công",
                stockReceiptService.updateReceipt(principal.getId(), id, request)));
    }

    @Operation(summary = "Xác nhận phiếu nhập kho: cộng tồn, tính giá vốn bình quân gia quyền và ghi lịch sử kho")
    @PostMapping({"/{id}/confirm", "/{id}/complete"})
    public ResponseEntity<ApiResponse<StockReceiptResponse>> confirm(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Xác nhận nhập kho thành công",
                stockReceiptService.confirmReceipt(principal.getId(), id)));
    }

    @Operation(summary = "Hủy phiếu nhập kho ở trạng thái DRAFT (không thay đổi tồn kho)")
    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<StockReceiptResponse>> cancel(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Đã hủy phiếu nhập kho nháp",
                stockReceiptService.cancelReceipt(principal.getId(), id)));
    }
}
