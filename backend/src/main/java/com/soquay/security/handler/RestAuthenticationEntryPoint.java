package com.soquay.security.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.soquay.common.constant.ErrorCode;
import com.soquay.common.dto.ApiResponse;
import com.soquay.security.jwt.JwtAuthenticationFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Component
@RequiredArgsConstructor
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException authException
    ) throws IOException {

        Object errorAttr = request.getAttribute(JwtAuthenticationFilter.AUTH_ERROR_ATTR);
        ErrorCode code = ErrorCode.UNAUTHORIZED;
        String message = "Phiên đăng nhập chưa được xác thực, vui lòng đăng nhập";

        if ("TOKEN_EXPIRED".equals(errorAttr)) {
            code = ErrorCode.TOKEN_EXPIRED;
            message = "Phiên đăng nhập đã hết hạn, vui lòng làm mới hoặc đăng nhập lại";
        } else if ("TOKEN_INVALID".equals(errorAttr)) {
            code = ErrorCode.TOKEN_INVALID;
            message = "Token xác thực không hợp lệ";
        } else if ("ACCOUNT_INACTIVE".equals(errorAttr)) {
            code = ErrorCode.ACCOUNT_INACTIVE;
            message = "Tài khoản không ở trạng thái hoạt động";
        }

        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getWriter(), ApiResponse.error(code, message));
    }
}
