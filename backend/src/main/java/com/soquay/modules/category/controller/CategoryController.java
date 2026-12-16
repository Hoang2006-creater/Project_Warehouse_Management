package com.soquay.modules.category.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.modules.category.dto.request.CategoryStatusUpdateRequest;
import com.soquay.modules.category.dto.request.CategoryUpsertRequest;
import com.soquay.modules.category.dto.response.CategoryResponse;
import com.soquay.modules.category.enums.CategoryStatus;
import com.soquay.modules.category.service.CategoryService;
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

import java.util.List;

@Tag(name = "Categories", description = "Quản lý danh mục sản phẩm theo cửa hàng")
@RestController
@RequestMapping("/api/v1/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;

    @Operation(summary = "Lấy danh sách danh mục của cửa hàng hiện tại")
    @GetMapping
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) CategoryStatus status
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách danh mục thành công",
                categoryService.listCategories(principal.getId(), q, status)));
    }

    @Operation(summary = "Lấy chi tiết danh mục theo ID")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CategoryResponse>> getById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy thông tin danh mục thành công",
                categoryService.getCategory(principal.getId(), id)));
    }

    @Operation(summary = "Tạo danh mục sản phẩm mới")
    @PostMapping
    public ResponseEntity<ApiResponse<CategoryResponse>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CategoryUpsertRequest request
    ) {
        CategoryResponse created = categoryService.createCategory(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo danh mục thành công", created));
    }

    @Operation(summary = "Cập nhật danh mục sản phẩm")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CategoryResponse>> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody CategoryUpsertRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Cập nhật danh mục thành công",
                categoryService.updateCategory(principal.getId(), id, request)));
    }

    @Operation(summary = "Cập nhật trạng thái kích hoạt / ngừng hoạt động của danh mục")
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<CategoryResponse>> updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody CategoryStatusUpdateRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Cập nhật trạng thái danh mục thành công",
                categoryService.updateStatus(principal.getId(), id, request)));
    }

    @Operation(summary = "Xóa mềm danh mục sản phẩm (chặn nếu còn sản phẩm)")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        categoryService.deleteCategory(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Xóa danh mục thành công"));
    }
}
