package com.soquay.modules.category.dto.request;

import com.soquay.modules.category.enums.CategoryStatus;
import jakarta.validation.constraints.NotNull;

public record CategoryStatusUpdateRequest(
        @NotNull(message = "Vui lòng chọn trạng thái danh mục")
        CategoryStatus status
) {
}
