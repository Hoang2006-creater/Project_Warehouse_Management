package com.soquay.modules.product.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.modules.product.dto.request.ProductPriceUpdateRequest;
import com.soquay.modules.product.dto.request.ProductStatusUpdateRequest;
import com.soquay.modules.product.dto.request.ProductUpsertRequest;
import com.soquay.modules.product.dto.response.ProductListResponse;
import com.soquay.modules.product.dto.response.ProductResponse;
import com.soquay.modules.product.enums.ProductStatus;
import com.soquay.modules.product.service.ProductService;
import com.soquay.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

@Tag(name = "Products", description = "Quản lý sản phẩm và bảng giá theo cửa hàng")
@RestController
@RequestMapping("/api/v1/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @Operation(summary = "Danh sách sản phẩm có tìm kiếm, lọc theo danh mục/trạng thái/giá, sắp xếp và phân trang")
    @GetMapping
    public ResponseEntity<ApiResponse<ProductListResponse>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) ProductStatus status,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách sản phẩm thành công",
                productService.listProducts(
                        principal.getId(), q, categoryId, status, minPrice, maxPrice, page, size, sortBy, sortDir
                )));
    }

    @Operation(summary = "Tìm sản phẩm đang bán theo đúng mức giá (phục vụ kiểm tra trùng giá & QR chung)")
    @GetMapping("/by-price")
    public ResponseEntity<ApiResponse<List<ProductResponse>>> findByPrice(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam BigDecimal amount,
            @RequestParam(required = false) Long excludeProductId
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Tìm kiếm sản phẩm theo giá thành công",
                productService.findActiveProductsByPrice(principal.getId(), amount, excludeProductId)));
    }

    @Operation(summary = "Lấy chi tiết sản phẩm theo ID")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> getById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy thông tin sản phẩm thành công",
                productService.getProduct(principal.getId(), id)));
    }

    @Operation(summary = "Tạo sản phẩm mới (tự sinh SKU nếu bỏ trống, cho phép trùng giá)")
    @PostMapping
    public ResponseEntity<ApiResponse<ProductResponse>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ProductUpsertRequest request
    ) {
        ProductResponse created = productService.createProduct(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo sản phẩm thành công", created));
    }

    @Operation(summary = "Cập nhật thông tin sản phẩm")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody ProductUpsertRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Cập nhật sản phẩm thành công",
                productService.updateProduct(principal.getId(), id, request)));
    }

    @Operation(summary = "Chỉnh nhanh giá bán sản phẩm")
    @PatchMapping("/{id}/price")
    public ResponseEntity<ApiResponse<ProductResponse>> updatePrice(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody ProductPriceUpdateRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Cập nhật giá bán thành công",
                productService.updatePrice(principal.getId(), id, request)));
    }

    @Operation(summary = "Chuyển trạng thái đang bán / ngừng kinh doanh")
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<ProductResponse>> updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody ProductStatusUpdateRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Cập nhật trạng thái sản phẩm thành công",
                productService.updateStatus(principal.getId(), id, request)));
    }

    @Operation(summary = "Xóa mềm sản phẩm")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        productService.deleteProduct(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Xóa sản phẩm thành công"));
    }
}
