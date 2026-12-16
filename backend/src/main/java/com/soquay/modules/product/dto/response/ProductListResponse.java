package com.soquay.modules.product.dto.response;

import com.soquay.common.dto.PageResponse;

public record ProductListResponse(
        PageResponse<ProductResponse> page,
        long totalProducts,
        long activeProducts,
        long inactiveProducts
) {
}
