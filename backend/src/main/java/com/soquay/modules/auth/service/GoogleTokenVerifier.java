package com.soquay.modules.auth.service;

public interface GoogleTokenVerifier {

    /**
     * Verifies a Google ID Token (signature, audience, issuer, expiration, email_verified)
     * and returns the verified user profile claims.
     */
    GoogleUserInfo verify(String idToken);
}
