package com.soquay.modules.store.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StoreUpsertRequest(
        @NotBlank(message = "Vui lòng nhập tên cửa hàng")
        @Size(min = 2, max = 150, message = "Tên cửa hàng phải từ 2 đến 150 ký tự")
        String name,

        @Size(max = 500, message = "Mô tả cửa hàng không vượt quá 500 ký tự")
        String description,

        @Size(max = 20, message = "Số điện thoại không vượt quá 20 ký tự")
        String phone,

        @Email(message = "Email cửa hàng không đúng định dạng")
        @Size(max = 255, message = "Email không vượt quá 255 ký tự")
        String email,

        @Size(max = 500, message = "Địa chỉ không vượt quá 500 ký tự")
        String address,

        @Size(max = 500, message = "Đường dẫn logo không vượt quá 500 ký tự")
        String logoUrl,

        Long businessTypeId
) {
}
