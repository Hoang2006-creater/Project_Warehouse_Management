package com.soquay.common.exception;

import com.soquay.common.constant.ErrorCode;
import lombok.Getter;
import org.springframework.http.HttpStatus;

import java.util.Map;

@Getter
public class AppException extends RuntimeException {

    private final HttpStatus status;
    private final ErrorCode errorCode;
    private final Map<String, String> errors;

    public AppException(HttpStatus status, ErrorCode errorCode, String message) {
        this(status, errorCode, message, null);
    }

    public AppException(HttpStatus status, ErrorCode errorCode, String message, Map<String, String> errors) {
        super(message);
        this.status = status;
        this.errorCode = errorCode;
        this.errors = errors;
    }
}
