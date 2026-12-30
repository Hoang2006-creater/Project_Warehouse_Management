package com.soquay.modules.payment.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpsertQrConfigRequest(
        @NotBlank(message = "Vui lòng chọn mã ngân hàng")
        @Size(max = 30, message = "Mã ngân hàng không vượt quá 30 ký tự")
        String bankCode,

        @NotBlank(message = "Vui lòng nhập tên ngân hàng")
        @Size(max = 150, message = "Tên ngân hàng không vượt quá 150 ký tự")
        String bankName,

        @NotBlank(message = "Vui lòng nhập số tài khoản ngân hàng")
        @Size(max = 50, message = "Số tài khoản không vượt quá 50 ký tự")
        String accountNumber,

        @NotBlank(message = "Vui lòng nhập tên chủ tài khoản")
        @Size(max = 150, message = "Tên chủ tài khoản không vượt quá 150 ký tự")
        String accountHolder,

        @Size(max = 30)
        String qrTemplate,

        @Size(max = 200, message = "Nội dung chuyển khoản mặc định không vượt quá 200 ký tự")
        String defaultDescription
) {
}
