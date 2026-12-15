package com.soquay.modules.auth.service;

import com.soquay.common.util.TokenHashUtil;
import com.soquay.config.AppProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory single-use store for Google Identity Services anti-CSRF / anti-replay nonces
 * and short-lived account-linking confirmation tokens.
 */
@Component
@RequiredArgsConstructor
public class GoogleNonceStore {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final AppProperties appProperties;
    private final ConcurrentHashMap<String, Instant> activeNonces = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, PendingGoogleLink> pendingLinks = new ConcurrentHashMap<>();

    public String issueNonce() {
        purgeExpired();
        String rawNonce = generateRandomToken();
        String nonceHash = TokenHashUtil.sha256Hex(rawNonce);
        Instant expiresAt = Instant.now().plusSeconds(appProperties.getGoogle().getNonceExpirationSeconds());
        activeNonces.put(nonceHash, expiresAt);
        return rawNonce;
    }

    /**
     * Validates that the Google ID token's nonce matches the browser session's HttpOnly cookie
     * and atomically consumes it to prevent replay attacks.
     */
    public boolean consumeAndValidateNonce(String tokenNonce, String cookieNonceHash) {
        if (tokenNonce == null || tokenNonce.isBlank() || cookieNonceHash == null || cookieNonceHash.isBlank()) {
            return false;
        }

        String tokenNonceHash = TokenHashUtil.sha256Hex(tokenNonce);
        boolean cookieMatches = MessageDigest.isEqual(
                tokenNonceHash.getBytes(StandardCharsets.UTF_8),
                cookieNonceHash.getBytes(StandardCharsets.UTF_8)
        );
        if (!cookieMatches) {
            return false;
        }

        Instant expiresAt = activeNonces.remove(tokenNonceHash);
        return expiresAt != null && expiresAt.isAfter(Instant.now());
    }

    public String issueLinkToken(Long userId, String email, String providerUserId, String picture) {
        purgeExpired();
        String rawToken = generateRandomToken();
        String tokenHash = TokenHashUtil.sha256Hex(rawToken);
        Instant expiresAt = Instant.now().plusSeconds(appProperties.getGoogle().getLinkTokenExpirationSeconds());
        pendingLinks.put(tokenHash, new PendingGoogleLink(userId, email, providerUserId, picture, expiresAt));
        return rawToken;
    }

    public Optional<PendingGoogleLink> getValidLink(String rawLinkToken) {
        if (rawLinkToken == null || rawLinkToken.isBlank()) {
            return Optional.empty();
        }
        String tokenHash = TokenHashUtil.sha256Hex(rawLinkToken);
        PendingGoogleLink pending = pendingLinks.get(tokenHash);
        if (pending == null) {
            return Optional.empty();
        }
        if (pending.expiresAt().isBefore(Instant.now())) {
            pendingLinks.remove(tokenHash);
            return Optional.empty();
        }
        return Optional.of(pending);
    }

    public Optional<PendingGoogleLink> consumeLink(String rawLinkToken) {
        if (rawLinkToken == null || rawLinkToken.isBlank()) {
            return Optional.empty();
        }
        String tokenHash = TokenHashUtil.sha256Hex(rawLinkToken);
        PendingGoogleLink pending = pendingLinks.remove(tokenHash);
        if (pending == null || pending.expiresAt().isBefore(Instant.now())) {
            return Optional.empty();
        }
        return Optional.of(pending);
    }

    private void purgeExpired() {
        Instant now = Instant.now();
        activeNonces.entrySet().removeIf(entry -> entry.getValue().isBefore(now));
        pendingLinks.entrySet().removeIf(entry -> entry.getValue().expiresAt().isBefore(now));
    }

    private String generateRandomToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public record PendingGoogleLink(
            Long userId,
            String email,
            String providerUserId,
            String picture,
            Instant expiresAt
    ) {
    }
}
