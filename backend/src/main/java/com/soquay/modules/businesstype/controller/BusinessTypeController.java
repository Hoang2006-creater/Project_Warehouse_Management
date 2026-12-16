package com.soquay.modules.businesstype.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.modules.businesstype.dto.response.BusinessTypeResponse;
import com.soquay.modules.businesstype.dto.response.SuggestedCategoryResponse;
import com.soquay.modules.businesstype.service.BusinessTypeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Business Types", description = "Danh sách loại hình kinh doanh và danh mục gợi ý")
@RestController
@RequestMapping("/api/v1/business-types")
@RequiredArgsConstructor
public class BusinessTypeController {

    private final BusinessTypeService businessTypeService;

    @Operation(summary = "Lấy danh sách loại hình kinh doanh đang hoạt động")
    @GetMapping
    public ResponseEntity<ApiResponse<List<BusinessTypeResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách loại hình kinh doanh thành công",
                businessTypeService.getAllActive()));
    }

    @Operation(summary = "Lấy chi tiết loại hình kinh doanh theo ID")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BusinessTypeResponse>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy thông tin loại hình kinh doanh thành công",
                businessTypeService.getById(id)));
    }

    @Operation(summary = "Lấy danh mục sản phẩm gợi ý theo loại hình kinh doanh")
    @GetMapping("/{id}/suggested-categories")
    public ResponseEntity<ApiResponse<List<SuggestedCategoryResponse>>> getSuggestedCategories(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh mục gợi ý thành công",
                businessTypeService.getSuggestedCategories(id)));
    }
}
