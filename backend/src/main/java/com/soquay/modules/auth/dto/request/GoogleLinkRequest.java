package com.soquay.modules.auth.dto.request;

import jakarta.validation.constraints.NotBlank;

public record GoogleLinkRequest(
        @NotBlank(message = "Mã xác thực liên kết không được để trống")
        String linkToken,

        @NotBlank(message = "Vui lòng nhập mật khẩu để xác thực tài khoản")
        String password
) {
}
