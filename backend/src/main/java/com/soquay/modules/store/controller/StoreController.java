package com.soquay.modules.store.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.modules.store.dto.request.StoreUpsertRequest;
import com.soquay.modules.store.dto.response.StoreResponse;
import com.soquay.modules.store.service.StoreService;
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
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Stores", description = "Quản lý thông tin cửa hàng của chủ tài khoản")
@RestController
@RequestMapping("/api/v1/stores")
@RequiredArgsConstructor
public class StoreController {

    private final StoreService storeService;

    @Operation(summary = "Tạo mới (hoặc cập nhật nếu đã tồn tại) cửa hàng chính của chủ tài khoản")
    @PostMapping
    public ResponseEntity<ApiResponse<StoreResponse>> createStore(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StoreUpsertRequest request
    ) {
        StoreResponse store = storeService.upsertPrimaryStore(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Lưu thông tin cửa hàng thành công", store));
    }

    @Operation(summary = "Lấy thông tin cửa hàng đang hoạt động của chủ tài khoản hiện tại")
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<StoreResponse>> getMyStore(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy thông tin cửa hàng thành công",
                storeService.getMyStore(principal.getId())));
    }

    @Operation(summary = "Lấy chi tiết cửa hàng theo ID (kiểm tra quyền sở hữu)")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<StoreResponse>> getStoreById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy thông tin cửa hàng thành công",
                storeService.getStoreById(principal.getId(), id)));
    }

    @Operation(summary = "Cập nhật thông tin cửa hàng theo ID (kiểm tra quyền sở hữu)")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<StoreResponse>> updateStore(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody StoreUpsertRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Cập nhật cửa hàng thành công",
                storeService.updateStore(principal.getId(), id, request)));
    }
}
