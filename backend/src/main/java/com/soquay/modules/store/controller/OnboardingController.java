package com.soquay.modules.store.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.modules.store.dto.request.OnboardingBusinessTypeRequest;
import com.soquay.modules.store.dto.request.OnboardingCategoriesRequest;
import com.soquay.modules.store.dto.request.StoreUpsertRequest;
import com.soquay.modules.store.dto.response.OnboardingStatusResponse;
import com.soquay.modules.store.service.StoreService;
import com.soquay.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Onboarding", description = "Tiến độ và các bước thiết lập cửa hàng ban đầu")
@RestController
@RequestMapping("/api/v1/onboarding")
@RequiredArgsConstructor
public class OnboardingController {

    private final StoreService storeService;

    @Operation(summary = "Lấy trạng thái thiết lập cửa hàng hiện tại")
    @GetMapping("/status")
    public ResponseEntity<ApiResponse<OnboardingStatusResponse>> getStatus(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy trạng thái thiết lập thành công",
                storeService.getOnboardingStatus(principal.getId())));
    }

    @Operation(summary = "Bước 1: Lưu thông tin cửa hàng")
    @PutMapping("/store")
    public ResponseEntity<ApiResponse<OnboardingStatusResponse>> saveStore(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StoreUpsertRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lưu thông tin cửa hàng thành công",
                storeService.updateOnboardingStore(principal.getId(), request)));
    }

    @Operation(summary = "Bước 2: Chọn loại hình kinh doanh")
    @PutMapping("/business-type")
    public ResponseEntity<ApiResponse<OnboardingStatusResponse>> saveBusinessType(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody OnboardingBusinessTypeRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Cập nhật loại hình kinh doanh thành công",
                storeService.updateOnboardingBusinessType(principal.getId(), request)));
    }

    @Operation(summary = "Bước 3: Lưu các danh mục gợi ý / tùy chỉnh đã chọn")
    @PutMapping("/categories")
    public ResponseEntity<ApiResponse<OnboardingStatusResponse>> saveCategories(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody OnboardingCategoriesRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lưu danh mục sản phẩm thành công",
                storeService.saveOnboardingCategories(principal.getId(), request)));
    }

    @Operation(summary = "Hoàn tất quy trình thiết lập cửa hàng")
    @PostMapping("/complete")
    public ResponseEntity<ApiResponse<OnboardingStatusResponse>> complete(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Hoàn tất thiết lập cửa hàng thành công",
                storeService.completeOnboarding(principal.getId())));
    }
}
