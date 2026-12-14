package com.soquay.modules.auth.service;

import com.soquay.modules.auth.dto.response.AuthResponse;

public record AuthResult(
        AuthResponse response,
        String refreshToken
) {
}
