package com.soquay.modules.user.dto;

import com.soquay.modules.user.enums.UserRole;
import com.soquay.modules.user.enums.UserStatus;

import java.time.Instant;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String avatarUrl,
        UserRole role,
        UserStatus status,
        Instant createdAt,
        Instant lastLoginAt
) {
}
