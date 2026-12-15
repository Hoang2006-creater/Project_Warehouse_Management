package com.soquay.modules.auth.service;

public record GoogleUserInfo(
        String sub,
        String email,
        boolean emailVerified,
        String name,
        String picture,
        String nonce
) {
}
