package com.soquay.modules.auth.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.config.AppProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Set;

@Slf4j
@Component
public class GoogleApiTokenVerifier implements GoogleTokenVerifier {

    private static final Set<String> VALID_ISSUERS = Set.of(
            "https://accounts.google.com",
            "accounts.google.com"
    );

    private final AppProperties appProperties;
    private volatile GoogleIdTokenVerifier cachedVerifier;
    private volatile String cachedClientId;

    public GoogleApiTokenVerifier(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    @Override
    public GoogleUserInfo verify(String idTokenString) {
        if (idTokenString == null || idTokenString.isBlank()) {
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.GOOGLE_TOKEN_INVALID,
                    "Google ID Token không hợp lệ");
        }

        String clientId = appProperties.getGoogle().getClientId();
        if (clientId == null || clientId.isBlank()) {
            throw new AppException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    ErrorCode.GOOGLE_NOT_CONFIGURED,
                    "Đăng nhập bằng Google chưa được cấu hình trên máy chủ");
        }

        GoogleIdToken idToken;
        try {
            idToken = getVerifier(clientId).verify(idTokenString.trim());
        } catch (GeneralSecurityException | IOException | IllegalArgumentException ex) {
            log.warn("Google ID token verification failed: {}", ex.getClass().getSimpleName());
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.GOOGLE_TOKEN_INVALID,
                    "Token đăng nhập Google không hợp lệ hoặc đã hết hạn");
        }

        if (idToken == null) {
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.GOOGLE_TOKEN_INVALID,
                    "Token đăng nhập Google không hợp lệ hoặc đã hết hạn");
        }

        GoogleIdToken.Payload payload = idToken.getPayload();
        String issuer = payload.getIssuer();
        if (issuer == null || !VALID_ISSUERS.contains(issuer)) {
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.GOOGLE_TOKEN_INVALID,
                    "Nguồn phát hành token Google không hợp lệ");
        }

        Object audience = payload.getAudience();
        boolean audienceMatches = clientId.equals(audience)
                || (payload.getAudienceAsList() != null && payload.getAudienceAsList().contains(clientId));
        if (!audienceMatches) {
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.GOOGLE_TOKEN_INVALID,
                    "Token Google không thuộc ứng dụng này");
        }

        Long exp = payload.getExpirationTimeSeconds();
        if (exp == null || Instant.ofEpochSecond(exp).isBefore(Instant.now())) {
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.GOOGLE_TOKEN_INVALID,
                    "Token đăng nhập Google đã hết hạn");
        }

        String sub = payload.getSubject();
        String email = payload.getEmail();
        if (sub == null || sub.isBlank() || email == null || email.isBlank()) {
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.GOOGLE_TOKEN_INVALID,
                    "Token Google thiếu thông tin định danh tài khoản");
        }

        boolean emailVerified = Boolean.TRUE.equals(payload.getEmailVerified());
        if (!emailVerified) {
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.GOOGLE_EMAIL_NOT_VERIFIED,
                    "Email Google của bạn chưa được xác minh");
        }

        String name = payload.get("name") instanceof String s ? s : null;
        String picture = payload.get("picture") instanceof String s ? s : null;
        String nonce = payload.getNonce();

        return new GoogleUserInfo(sub, email, true, name, picture, nonce);
    }

    private GoogleIdTokenVerifier getVerifier(String clientId) {
        GoogleIdTokenVerifier verifier = this.cachedVerifier;
        if (verifier != null && clientId.equals(this.cachedClientId)) {
            return verifier;
        }
        synchronized (this) {
            if (this.cachedVerifier == null || !clientId.equals(this.cachedClientId)) {
                this.cachedVerifier = new GoogleIdTokenVerifier.Builder(
                        new NetHttpTransport(),
                        GsonFactory.getDefaultInstance()
                )
                        .setAudience(Collections.singletonList(clientId))
                        .setIssuers(List.of("https://accounts.google.com", "accounts.google.com"))
                        .build();
                this.cachedClientId = clientId;
            }
            return this.cachedVerifier;
        }
    }
}
