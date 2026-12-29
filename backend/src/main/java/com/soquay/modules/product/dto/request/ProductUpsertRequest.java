package com.soquay.modules.product.dto.request;

import com.soquay.modules.product.enums.ProductStatus;
import com.soquay.modules.product.enums.ProductType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ProductUpsertRequest(
        @NotBlank(message = "Vui lòng nhập tên sản phẩm")
        @Size(min = 1, max = 200, message = "Tên sản phẩm phải từ 1 đến 200 ký tự")
        String name,

        @Size(max = 100, message = "Mã SKU không vượt quá 100 ký tự")
        String sku,

        Long categoryId,

        @NotNull(message = "Vui lòng chọn đơn vị tính")
        Long unitId,

        @NotNull(message = "Vui lòng nhập giá bán")
        @DecimalMin(value = "0.00", message = "Giá bán không được âm")
        @Digits(integer = 17, fraction = 2, message = "Giá bán không đúng định dạng số")
        BigDecimal sellingPrice,

        @NotNull(message = "Vui lòng chọn loại sản phẩm")
        ProductType productType,

        ProductStatus status,

        @Size(max = 500, message = "Đường dẫn ảnh không vượt quá 500 ký tự")
        String imageUrl,

        @Size(max = 5000, message = "Mô tả không vượt quá 5000 ký tự")
        String description,

        @DecimalMin(value = "0.00", message = "Ngưỡng tồn tối thiểu không được âm")
        BigDecimal minimumStock
) {
}
