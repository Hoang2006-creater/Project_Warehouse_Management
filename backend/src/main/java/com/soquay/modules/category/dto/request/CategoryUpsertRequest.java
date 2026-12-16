package com.soquay.modules.category.dto.request;

import com.soquay.modules.category.enums.CategoryStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryUpsertRequest(
        @NotBlank(message = "Vui lòng nhập tên danh mục")
        @Size(min = 1, max = 150, message = "Tên danh mục phải từ 1 đến 150 ký tự")
        String name,

        @Size(max = 500, message = "Mô tả không vượt quá 500 ký tự")
        String description,

        @Size(max = 500, message = "Đường dẫn ảnh không vượt quá 500 ký tự")
        String imageUrl,

        @Min(value = 0, message = "Thứ tự hiển thị không được âm")
        Integer sortOrder,

        CategoryStatus status
) {
}
