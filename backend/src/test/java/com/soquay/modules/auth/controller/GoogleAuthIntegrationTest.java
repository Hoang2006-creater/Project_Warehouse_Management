package com.soquay.modules.auth.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.modules.auth.enums.AuthProvider;
import com.soquay.modules.auth.repository.RefreshTokenRepository;
import com.soquay.modules.auth.repository.UserIdentityRepository;
import com.soquay.modules.auth.service.GoogleTokenVerifier;
import com.soquay.modules.auth.service.GoogleUserInfo;
import com.soquay.modules.user.entity.User;
import com.soquay.modules.user.enums.UserRole;
import com.soquay.modules.user.enums.UserStatus;
import com.soquay.modules.user.repository.UserRepository;
import com.soquay.security.LoginRateLimiter;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GoogleAuthIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserIdentityRepository userIdentityRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private LoginRateLimiter loginRateLimiter;

    @MockitoBean
    private GoogleTokenVerifier googleTokenVerifier;

    @BeforeEach
    void setUp() {
        userIdentityRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        userRepository.deleteAll();
        loginRateLimiter.clearAll();
    }

    private NonceSession requestNonce() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/v1/auth/google/nonce"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.nonce").isNotEmpty())
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        String nonce = body.path("data").path("nonce").asText();
        String setCookie = result.getResponse().getHeader(HttpHeaders.SET_COOKIE);
        assertThat(setCookie).contains("so_quay_google_nonce=");
        String cookieVal = extractCookieValue(List.of(setCookie), "so_quay_google_nonce");
        return new NonceSession(nonce, new Cookie("so_quay_google_nonce", cookieVal));
    }

    private String extractCookieValue(List<String> setCookies, String cookieName) {
        for (String header : setCookies) {
            if (header.startsWith(cookieName + "=")) {
                String valuePart = header.substring((cookieName + "=").length());
                int semiIdx = valuePart.indexOf(';');
                return semiIdx >= 0 ? valuePart.substring(0, semiIdx) : valuePart;
            }
        }
        return null;
    }

    @Test
    @DisplayName("Đăng nhập Google lần đầu tạo OWNER mới (password_hash=NULL), lần 2 không tạo trùng, hỗ trợ Refresh & Logout")
    void googleLogin_firstAndSecondTime_andRefreshLogout_success() throws Exception {
        NonceSession nonce1 = requestNonce();
        when(googleTokenVerifier.verify(eq("valid-google-token-1"))).thenReturn(new GoogleUserInfo(
                "google-sub-001",
                "Owner.Google@Example.COM",
                true,
                "Nguyễn Văn Google",
                "https://lh3.googleusercontent.com/avatar1.png",
                nonce1.nonce()
        ));

        // First login: auto-creates user + identity
        MvcResult firstLogin = mockMvc.perform(post("/api/v1/auth/google")
                        .cookie(nonce1.cookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", "valid-google-token-1"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.data.user.email").value("owner.google@example.com"))
                .andExpect(jsonPath("$.data.user.fullName").value("Nguyễn Văn Google"))
                .andExpect(jsonPath("$.data.user.role").value("OWNER"))
                .andExpect(jsonPath("$.data.user.status").value("ACTIVE"))
                .andReturn();

        assertThat(userRepository.count()).isEqualTo(1);
        assertThat(userIdentityRepository.count()).isEqualTo(1);
        User created = userRepository.findByEmail("owner.google@example.com").orElseThrow();
        assertThat(created.getPasswordHash()).isNull();
        assertThat(created.getLastLoginAt()).isNotNull();

        // Google-only user attempting password login is rejected safely (no NPE/500)
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "owner.google@example.com",
                                "password", "AnyPassword123!"
                        ))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));

        // Second login with same sub -> reuses existing user, no duplicate
        NonceSession nonce2 = requestNonce();
        when(googleTokenVerifier.verify(eq("valid-google-token-2"))).thenReturn(new GoogleUserInfo(
                "google-sub-001",
                "owner.google@example.com",
                true,
                "Nguyễn Văn Google",
                "https://lh3.googleusercontent.com/avatar1.png",
                nonce2.nonce()
        ));

        MvcResult secondLogin = mockMvc.perform(post("/api/v1/auth/google")
                        .cookie(nonce2.cookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", "valid-google-token-2"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.user.id").value(created.getId()))
                .andReturn();

        assertThat(userRepository.count()).isEqualTo(1);
        assertThat(userIdentityRepository.count()).isEqualTo(1);

        // Verify Refresh Token rotation works on Google-issued session
        String refreshCookieVal = extractCookieValue(
                secondLogin.getResponse().getHeaders(HttpHeaders.SET_COOKIE),
                "so_quay_refresh_token"
        );
        assertThat(refreshCookieVal).isNotBlank();

        MvcResult refreshRes = mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(new Cookie("so_quay_refresh_token", refreshCookieVal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andReturn();

        String rotatedRefreshVal = extractCookieValue(
                refreshRes.getResponse().getHeaders(HttpHeaders.SET_COOKIE),
                "so_quay_refresh_token"
        );
        assertThat(rotatedRefreshVal).isNotBlank().isNotEqualTo(refreshCookieVal);

        // Verify Logout revokes session
        mockMvc.perform(post("/api/v1/auth/logout")
                        .cookie(new Cookie("so_quay_refresh_token", rotatedRefreshVal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(new Cookie("so_quay_refresh_token", rotatedRefreshVal)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Từ chối Google ID Token sai, hết hạn, hoặc sai audience")
    void googleLogin_invalidExpiredWrongAudienceToken_returns401() throws Exception {
        NonceSession nonce = requestNonce();
        when(googleTokenVerifier.verify(eq("bad-token")))
                .thenThrow(new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.GOOGLE_TOKEN_INVALID, "Token không hợp lệ"));
        when(googleTokenVerifier.verify(eq("expired-token")))
                .thenThrow(new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.GOOGLE_TOKEN_INVALID, "Token đã hết hạn"));
        when(googleTokenVerifier.verify(eq("wrong-aud-token")))
                .thenThrow(new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.GOOGLE_TOKEN_INVALID, "Sai audience"));

        for (String token : List.of("bad-token", "expired-token", "wrong-aud-token")) {
            mockMvc.perform(post("/api/v1/auth/google")
                            .cookie(nonce.cookie())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("idToken", token))))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("GOOGLE_TOKEN_INVALID"));
        }
        assertThat(userRepository.count()).isZero();
    }

    @Test
    @DisplayName("Từ chối khi Nonce sai, thiếu cookie nonce, hoặc bị dùng lại (replay)")
    void googleLogin_invalidOrReplayedNonce_returns401() throws Exception {
        NonceSession nonceSession = requestNonce();

        // Wrong nonce inside token
        when(googleTokenVerifier.verify(eq("wrong-nonce-token"))).thenReturn(new GoogleUserInfo(
                "google-sub-nonce",
                "nonce@example.com",
                true,
                "Nonce User",
                null,
                "tampered-nonce"
        ));
        mockMvc.perform(post("/api/v1/auth/google")
                        .cookie(nonceSession.cookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", "wrong-nonce-token"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("GOOGLE_NONCE_INVALID"));

        // Valid first use consumes the nonce
        when(googleTokenVerifier.verify(eq("valid-once-token"))).thenReturn(new GoogleUserInfo(
                "google-sub-nonce",
                "nonce@example.com",
                true,
                "Nonce User",
                null,
                nonceSession.nonce()
        ));
        mockMvc.perform(post("/api/v1/auth/google")
                        .cookie(nonceSession.cookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", "valid-once-token"))))
                .andExpect(status().isOk());

        // Replay with the exact same nonce & cookie MUST fail
        mockMvc.perform(post("/api/v1/auth/google")
                        .cookie(nonceSession.cookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", "valid-once-token"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("GOOGLE_NONCE_INVALID"));
    }

    @Test
    @DisplayName("Từ chối khi email Google chưa được xác minh")
    void googleLogin_unverifiedEmail_returns401() throws Exception {
        NonceSession nonce = requestNonce();
        when(googleTokenVerifier.verify(eq("unverified-email-token"))).thenReturn(new GoogleUserInfo(
                "google-sub-unverified",
                "unverified@example.com",
                false,
                "Unverified User",
                null,
                nonce.nonce()
        ));

        mockMvc.perform(post("/api/v1/auth/google")
                        .cookie(nonce.cookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", "unverified-email-token"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("GOOGLE_EMAIL_NOT_VERIFIED"));

        assertThat(userRepository.count()).isZero();
    }

    @Test
    @DisplayName("Trường hợp 3: Email đã tồn tại (đăng ký bằng mật khẩu) không tự động liên kết, yêu cầu xác thực mật khẩu trước khi liên kết")
    void googleLogin_existingEmail_requiresPasswordVerificationThenLinks() throws Exception {
        User existing = userRepository.saveAndFlush(User.builder()
                .fullName("Chủ Quầy Cũ")
                .email("existing@example.com")
                .passwordHash(passwordEncoder.encode("ExistingPass123!"))
                .role(UserRole.OWNER)
                .status(UserStatus.ACTIVE)
                .build());

        NonceSession nonce = requestNonce();
        when(googleTokenVerifier.verify(eq("google-existing-email-token"))).thenReturn(new GoogleUserInfo(
                "google-sub-existing",
                "existing@example.com",
                true,
                "Chủ Quầy Cũ",
                "https://lh3.googleusercontent.com/existing.png",
                nonce.nonce()
        ));

        // Step 1: /auth/google returns 409 GOOGLE_LINK_REQUIRED with linkToken, does NOT auto-link
        MvcResult conflictResult = mockMvc.perform(post("/api/v1/auth/google")
                        .cookie(nonce.cookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", "google-existing-email-token"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("GOOGLE_LINK_REQUIRED"))
                .andExpect(jsonPath("$.errors.linkToken").isNotEmpty())
                .andReturn();

        assertThat(userIdentityRepository.count()).isZero();
        assertThat(userRepository.count()).isEqualTo(1);

        String linkToken = objectMapper.readTree(conflictResult.getResponse().getContentAsString())
                .path("errors").path("linkToken").asText();

        // Step 2: Wrong password fails and does not link
        mockMvc.perform(post("/api/v1/auth/google/link")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "linkToken", linkToken,
                                "password", "WrongPassword123!"
                        ))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
        assertThat(userIdentityRepository.count()).isZero();

        // Step 3: Correct password verifies ownership, links Google, and returns JWT + Refresh Cookie
        mockMvc.perform(post("/api/v1/auth/google/link")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "linkToken", linkToken,
                                "password", "ExistingPass123!"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.data.user.id").value(existing.getId()));

        assertThat(userRepository.count()).isEqualTo(1);
        assertThat(userIdentityRepository.existsByUserIdAndProvider(existing.getId(), AuthProvider.GOOGLE)).isTrue();

        // Step 4: Password login still works after linking Google
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "existing@example.com",
                                "password", "ExistingPass123!"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty());
    }

    @Test
    @DisplayName("Trường hợp 4: Tài khoản bị khóa (LOCKED) bị từ chối đăng nhập Google")
    void googleLogin_lockedAccount_returns403() throws Exception {
        userRepository.saveAndFlush(User.builder()
                .fullName("Tài Khoản Bị Khóa")
                .email("locked.google@example.com")
                .passwordHash(null)
                .role(UserRole.OWNER)
                .status(UserStatus.LOCKED)
                .build());

        NonceSession nonce = requestNonce();
        when(googleTokenVerifier.verify(eq("locked-token"))).thenReturn(new GoogleUserInfo(
                "google-sub-locked",
                "locked.google@example.com",
                true,
                "Tài Khoản Bị Khóa",
                null,
                nonce.nonce()
        ));

        mockMvc.perform(post("/api/v1/auth/google")
                        .cookie(nonce.cookie())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", "locked-token"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
    }

    private record NonceSession(String nonce, Cookie cookie) {
    }
}
