package com.soquay.modules.auth.dto.response;

import com.soquay.modules.user.dto.UserResponse;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        UserResponse user
) {
}
