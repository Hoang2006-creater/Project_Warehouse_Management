package com.soquay.modules.auth.dto.response;

public record GoogleNonceResponse(
        String nonce,
        long expiresIn
) {
}
