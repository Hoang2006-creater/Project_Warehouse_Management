package com.soquay.common.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.soquay.common.constant.ErrorCode;
import com.soquay.common.util.TimeUtil;
import lombok.Builder;
import lombok.Getter;

import java.util.Map;

@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {

    private final boolean success;
    private final String code;
    private final String message;
    private final T data;
    private final Map<String, String> errors;
    private final String timestamp;

    public static <T> ApiResponse<T> ok(String message, T data) {
        return ApiResponse.<T>builder()
                .success(true)
                .message(message)
                .data(data)
                .timestamp(TimeUtil.nowVietnamIso())
                .build();
    }

    public static ApiResponse<Void> ok(String message) {
        return ApiResponse.<Void>builder()
                .success(true)
                .message(message)
                .timestamp(TimeUtil.nowVietnamIso())
                .build();
    }

    public static <T> ApiResponse<T> error(ErrorCode code, String message) {
        return error(code, message, null);
    }

    public static <T> ApiResponse<T> error(ErrorCode code, String message, Map<String, String> errors) {
        return ApiResponse.<T>builder()
                .success(false)
                .code(code.name())
                .message(message)
                .errors(errors)
                .timestamp(TimeUtil.nowVietnamIso())
                .build();
    }
}
