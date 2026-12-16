package com.soquay.modules.businesstype.dto.response;

public record BusinessTypeResponse(
        Long id,
        String code,
        String name,
        String description,
        String icon,
        String status,
        Integer sortOrder
) {
}
