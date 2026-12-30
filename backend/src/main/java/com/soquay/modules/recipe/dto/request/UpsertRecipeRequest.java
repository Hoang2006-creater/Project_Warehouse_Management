package com.soquay.modules.recipe.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record UpsertRecipeRequest(
        @Valid
        @NotNull(message = "Danh sách nguyên liệu không được để trống")
        List<RecipeItemRequest> items
) {
}
