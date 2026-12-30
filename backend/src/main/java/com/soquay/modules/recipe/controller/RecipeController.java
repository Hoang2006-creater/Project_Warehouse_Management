package com.soquay.modules.recipe.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.modules.recipe.dto.request.UpsertRecipeRequest;
import com.soquay.modules.recipe.dto.response.ProductRecipeSummaryResponse;
import com.soquay.modules.recipe.service.RecipeService;
import com.soquay.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Recipes", description = "Thiết lập công thức & định lượng nguyên liệu cho món pha chế (T05)")
@RestController
@RequestMapping("/api/v1/recipes")
@RequiredArgsConstructor
public class RecipeController {

    private final RecipeService recipeService;

    @Operation(summary = "Danh sách sản phẩm pha chế (MADE_TO_ORDER) kèm trạng thái công thức và giá vốn ước tính")
    @GetMapping
    public ResponseEntity<ApiResponse<List<ProductRecipeSummaryResponse>>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String q
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách công thức món thành công",
                recipeService.listMadeToOrderRecipes(principal.getId(), q)));
    }

    @Operation(summary = "Xem chi tiết công thức định lượng của một sản phẩm pha chế")
    @GetMapping("/product/{productId}")
    public ResponseEntity<ApiResponse<ProductRecipeSummaryResponse>> getByProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy chi tiết công thức thành công",
                recipeService.getRecipeByProduct(principal.getId(), productId)));
    }

    @Operation(summary = "Lưu hoặc cập nhật toàn bộ định lượng nguyên liệu cho sản phẩm pha chế")
    @PutMapping("/product/{productId}")
    public ResponseEntity<ApiResponse<ProductRecipeSummaryResponse>> upsert(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId,
            @Valid @RequestBody UpsertRecipeRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lưu công thức định lượng thành công",
                recipeService.upsertRecipe(principal.getId(), productId, request)));
    }

    @Operation(summary = "Xóa công thức định lượng của sản phẩm")
    @DeleteMapping("/product/{productId}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId
    ) {
        recipeService.deleteRecipe(principal.getId(), productId);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa công thức món", null));
    }
}
