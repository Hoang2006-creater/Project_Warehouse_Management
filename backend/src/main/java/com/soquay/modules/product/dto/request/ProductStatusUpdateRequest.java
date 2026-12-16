package com.soquay.modules.product.dto.request;

import com.soquay.modules.product.enums.ProductStatus;
import jakarta.validation.constraints.NotNull;

public record ProductStatusUpdateRequest(
        @NotNull(message = "Vui lòng chọn trạng thái sản phẩm")
        ProductStatus status
) {
}
