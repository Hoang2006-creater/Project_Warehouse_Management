package com.soquay.modules.payment.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.modules.payment.dto.request.ConfirmBankTransactionRequest;
import com.soquay.modules.payment.dto.request.SimulateTransactionRequest;
import com.soquay.modules.payment.dto.request.UpsertQrConfigRequest;
import com.soquay.modules.payment.dto.response.BankTransactionListResponse;
import com.soquay.modules.payment.dto.response.BankTransactionResponse;
import com.soquay.modules.payment.dto.response.CombinationMatchResponse;
import com.soquay.modules.payment.dto.response.QrConfigResponse;
import com.soquay.modules.payment.enums.BankTransactionMatchStatus;
import com.soquay.modules.payment.service.BankPaymentService;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;

@Tag(name = "Common QR & Bank Transactions", description = "Cấu hình QR chung, giao dịch ngân hàng giả lập, tìm tổ hợp món & xác nhận trừ kho (T06 & T07)")
@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class BankPaymentController {

    private final BankPaymentService bankPaymentService;

    @Operation(summary = "Lấy cấu hình tài khoản ngân hàng & mã VietQR chung của cửa hàng")
    @GetMapping("/qr-config")
    public ResponseEntity<ApiResponse<QrConfigResponse>> getQrConfig(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy cấu hình QR chung thành công",
                bankPaymentService.getQrConfig(principal.getId())));
    }

    @Operation(summary = "Lưu hoặc cập nhật cấu hình tài khoản ngân hàng nhận tiền QR chung")
    @PutMapping("/qr-config")
    public ResponseEntity<ApiResponse<QrConfigResponse>> upsertQrConfig(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpsertQrConfigRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lưu cấu hình QR chung thành công",
                bankPaymentService.upsertQrConfig(principal.getId(), request)));
    }

    @Operation(summary = "Danh sách giao dịch ngân hàng (chờ đối soát / đã xác nhận / bỏ qua)")
    @GetMapping("/transactions")
    public ResponseEntity<ApiResponse<BankTransactionListResponse>> listTransactions(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) BankTransactionMatchStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách giao dịch ngân hàng thành công",
                bankPaymentService.listTransactions(principal.getId(), q, status, page, size)));
    }

    @Operation(summary = "Giả lập một giao dịch chuyển khoản tiền vào QR chung (lưu thật vào Database)")
    @PostMapping("/transactions/simulate")
    public ResponseEntity<ApiResponse<BankTransactionResponse>> simulate(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SimulateTransactionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(
                "Đã tạo giao dịch chuyển khoản giả lập thành công",
                bankPaymentService.simulateIncomingTransaction(principal.getId(), request)));
    }

    @Operation(summary = "Tìm tổ hợp sản phẩm có tổng tiền khớp chính xác số tiền của giao dịch")
    @GetMapping("/transactions/{id}/suggestions")
    public ResponseEntity<ApiResponse<CombinationMatchResponse>> suggestions(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Tìm tổ hợp sản phẩm khớp số tiền thành công",
                bankPaymentService.getSuggestionsForTransaction(principal.getId(), id)));
    }

    @Operation(summary = "Tìm nhanh tổ hợp sản phẩm khớp một số tiền bất kỳ")
    @GetMapping("/match-amount")
    public ResponseEntity<ApiResponse<CombinationMatchResponse>> matchAmount(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam BigDecimal amount
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Tìm tổ hợp sản phẩm thành công",
                bankPaymentService.matchAmount(principal.getId(), amount)));
    }

    @Operation(summary = "Xác nhận giao dịch QR chung: tạo đơn hàng, lưu snapshot giá & trừ tồn kho nguyên tử")
    @PostMapping("/transactions/{id}/confirm")
    public ResponseEntity<ApiResponse<BankTransactionResponse>> confirm(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody ConfirmBankTransactionRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Xác nhận giao dịch & trừ kho thành công",
                bankPaymentService.confirmTransaction(principal.getId(), id, request)));
    }

    @Operation(summary = "Bỏ qua giao dịch không phải doanh thu bán hàng (không trừ kho)")
    @PostMapping("/transactions/{id}/ignore")
    public ResponseEntity<ApiResponse<BankTransactionResponse>> ignore(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Đã đánh dấu bỏ qua giao dịch",
                bankPaymentService.ignoreTransaction(principal.getId(), id)));
    }
}
