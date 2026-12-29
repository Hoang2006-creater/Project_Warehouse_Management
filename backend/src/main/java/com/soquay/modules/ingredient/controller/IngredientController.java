package com.soquay.modules.ingredient.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.modules.ingredient.dto.request.IngredientStatusUpdateRequest;
import com.soquay.modules.ingredient.dto.request.IngredientUpsertRequest;
import com.soquay.modules.ingredient.dto.response.IngredientListResponse;
import com.soquay.modules.ingredient.dto.response.IngredientResponse;
import com.soquay.modules.ingredient.enums.IngredientStatus;
import com.soquay.modules.ingredient.service.IngredientService;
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

@Tag(name = "Ingredients", description = "Quản lý nguyên liệu pha chế/chế biến theo cửa hàng")
@RestController
@RequestMapping("/api/v1/ingredients")
@RequiredArgsConstructor
public class IngredientController {

    private final IngredientService ingredientService;

    @Operation(summary = "Danh sách nguyên liệu có tìm kiếm, lọc trạng thái/đơn vị, sắp xếp, phân trang và thống kê tồn")
    @GetMapping
    public ResponseEntity<ApiResponse<IngredientListResponse>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) IngredientStatus status,
            @RequestParam(required = false) Long unitId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách nguyên liệu thành công",
                ingredientService.listIngredients(principal.getId(), q, status, unitId, page, size, sortBy, sortDir)));
    }

    @Operation(summary = "Lấy chi tiết nguyên liệu theo ID")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<IngredientResponse>> getById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy thông tin nguyên liệu thành công",
                ingredientService.getIngredient(principal.getId(), id)));
    }

    @Operation(summary = "Thêm nguyên liệu mới (tự sinh mã NL000001 nếu bỏ trống)")
    @PostMapping
    public ResponseEntity<ApiResponse<IngredientResponse>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody IngredientUpsertRequest request
    ) {
        IngredientResponse created = ingredientService.createIngredient(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tạo nguyên liệu thành công", created));
    }

    @Operation(summary = "Cập nhật thông tin nguyên liệu (không cho sửa tồn kho trực tiếp, khóa đơn vị nếu đã có lịch sử nhập)")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<IngredientResponse>> update(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody IngredientUpsertRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Cập nhật nguyên liệu thành công",
                ingredientService.updateIngredient(principal.getId(), id, request)));
    }

    @Operation(summary = "Bật/tắt trạng thái sử dụng nguyên liệu")
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<IngredientResponse>> updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody IngredientStatusUpdateRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Cập nhật trạng thái nguyên liệu thành công",
                ingredientService.updateStatus(principal.getId(), id, request)));
    }

    @Operation(summary = "Xóa mềm nguyên liệu (chặn nếu đang còn tồn kho > 0)")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        ingredientService.deleteIngredient(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Xóa nguyên liệu thành công"));
    }
}
