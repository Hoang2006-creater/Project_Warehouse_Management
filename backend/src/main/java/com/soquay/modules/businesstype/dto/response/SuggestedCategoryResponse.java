package com.soquay.modules.businesstype.dto.response;

public record SuggestedCategoryResponse(
        String name,
        String description,
        int sortOrder
) {
}
