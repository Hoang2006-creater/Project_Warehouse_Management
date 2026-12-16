package com.soquay.modules.store.dto.request;

import jakarta.validation.constraints.NotNull;

public record OnboardingBusinessTypeRequest(
        @NotNull(message = "Vui lòng chọn loại hình kinh doanh")
        Long businessTypeId
) {
}
