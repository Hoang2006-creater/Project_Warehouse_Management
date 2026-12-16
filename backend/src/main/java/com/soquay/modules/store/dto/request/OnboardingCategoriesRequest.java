package com.soquay.modules.store.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record OnboardingCategoriesRequest(
        @Valid
        List<CategoryItem> categories
) {
    public record CategoryItem(
            @NotBlank(message = "Tên danh mục không được để trống")
            @Size(max = 150, message = "Tên danh mục không vượt quá 150 ký tự")
            String name,

            @Size(max = 500, message = "Mô tả danh mục không vượt quá 500 ký tự")
            String description,

            Integer sortOrder
    ) {
    }
}
