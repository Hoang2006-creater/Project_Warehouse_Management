package com.soquay.modules.order.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.common.dto.PageResponse;
import com.soquay.modules.order.dto.request.CreateOrderRequest;
import com.soquay.modules.order.dto.response.OrderResponse;
import com.soquay.modules.order.dto.response.OrderSummaryResponse;
import com.soquay.modules.order.enums.OrderPaymentMethod;
import com.soquay.modules.order.enums.OrderSource;
import com.soquay.modules.order.service.OrderService;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@Tag(name = "Orders & POS", description = "Bán hàng tại quầy (POS), tạo đơn hàng lưu snapshot giá bán/giá vốn & trừ kho (T08)")
@RestController
@RequestMapping("/api/v1/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @Operation(summary = "Danh sách đơn hàng của cửa hàng (lọc theo phương thức thanh toán, nguồn đơn, ngày)")
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<OrderResponse>>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) OrderPaymentMethod paymentMethod,
            @RequestParam(required = false) OrderSource orderSource,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách đơn hàng thành công",
                orderService.listOrders(principal.getId(), q, paymentMethod, orderSource, fromDate, toDate, page, size)));
    }

    @Operation(summary = "Tổng hợp doanh thu, số đơn, giá vốn và lợi nhuận gộp thực tế")
    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<OrderSummaryResponse>> summary(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy thống kê đơn hàng thành công",
                orderService.getSummary(principal.getId())));
    }

    @Operation(summary = "Chi tiết đơn hàng kèm snapshot giá bán, giá vốn và lợi nhuận từng món")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderResponse>> getById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy chi tiết đơn hàng thành công",
                orderService.getOrder(principal.getId(), id)));
    }

    @Operation(summary = "Tạo đơn bán hàng tại quầy (POS): lưu snapshot giá bán & tự động trừ kho")
    @PostMapping
    public ResponseEntity<ApiResponse<OrderResponse>> createPosOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateOrderRequest request
    ) {
        OrderResponse created = orderService.createPosOrder(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo đơn hàng thành công", created));
    }
}
