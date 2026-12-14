package com.soquay.modules.auth.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.soquay.config.AppProperties;
import com.soquay.modules.auth.repository.RefreshTokenRepository;
import com.soquay.modules.user.entity.User;
import com.soquay.modules.user.enums.UserRole;
import com.soquay.modules.user.enums.UserStatus;
import com.soquay.modules.user.repository.UserRepository;
import com.soquay.security.LoginRateLimiter;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private LoginRateLimiter loginRateLimiter;

    @Autowired
    private AppProperties appProperties;

    @BeforeEach
    void setUp() {
        refreshTokenRepository.deleteAll();
        userRepository.deleteAll();
        loginRateLimiter.clearAll();
    }

    @Test
    @DisplayName("Đăng ký thành công với email chuẩn hóa, role OWNER, không trả password")
    void register_success() throws Exception {
        Map<String, Object> body = Map.of(
                "fullName", "Vũ Đức Huy Hoàng",
                "email", "  Hoang@Example.COM ",
                "phone", "0987654321",
                "password", "ExamplePassword123!",
                "confirmPassword", "ExamplePassword123!"
        );

        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value("hoang@example.com"))
                .andExpect(jsonPath("$.data.phone").value("0987654321"))
                .andExpect(jsonPath("$.data.role").value("OWNER"))
                .andExpect(jsonPath("$.data.status").value("ACTIVE"))
                .andExpect(jsonPath("$.data.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.timestamp").isNotEmpty())
                .andReturn();

        assertThat(result.getResponse().getContentAsString()).doesNotContain("ExamplePassword123!");
        User saved = userRepository.findByEmail("hoang@example.com").orElseThrow();
        assertThat(passwordEncoder.matches("ExamplePassword123!", saved.getPasswordHash())).isTrue();
    }

    @Test
    @DisplayName("Không thể tự đăng ký quyền SYSTEM_ADMIN")
    void register_cannotSelfAssignSystemAdmin() throws Exception {
        Map<String, Object> body = Map.of(
                "fullName", "Người dùng thử nghiệm",
                "email", "attacker@example.com",
                "password", "ExamplePassword123!",
                "confirmPassword", "ExamplePassword123!",
                "role", "SYSTEM_ADMIN"
        );

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.role").value("OWNER"));

        User saved = userRepository.findByEmail("attacker@example.com").orElseThrow();
        assertThat(saved.getRole()).isEqualTo(UserRole.OWNER);
    }

    @Test
    @DisplayName("Đăng ký email trùng trả về 409 Conflict")
    void register_duplicateEmail_returns409() throws Exception {
        createUser("hoang@example.com", "0987654321", UserStatus.ACTIVE);

        Map<String, Object> body = Map.of(
                "fullName", "Trùng Email",
                "email", "HOANG@example.com",
                "password", "ExamplePassword123!",
                "confirmPassword", "ExamplePassword123!"
        );

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_EXISTS"))
                .andExpect(jsonPath("$.errors.email").isNotEmpty());
    }

    @Test
    @DisplayName("Đăng ký số điện thoại trùng trả về 409 Conflict")
    void register_duplicatePhone_returns409() throws Exception {
        createUser("first@example.com", "0987654321", UserStatus.ACTIVE);

        Map<String, Object> body = Map.of(
                "fullName", "Trùng SĐT",
                "email", "second@example.com",
                "phone", "0987 654 321",
                "password", "ExamplePassword123!",
                "confirmPassword", "ExamplePassword123!"
        );

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.code").value("PHONE_ALREADY_EXISTS"))
                .andExpect(jsonPath("$.errors.phone").isNotEmpty());
    }

    @Test
    @DisplayName("Email sai định dạng trả về 400 Validation Error")
    void register_invalidEmail_returns400() throws Exception {
        Map<String, Object> body = Map.of(
                "fullName", "Hoàng",
                "email", "not-an-email",
                "password", "ExamplePassword123!",
                "confirmPassword", "ExamplePassword123!"
        );

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.email").isNotEmpty());
    }

    @Test
    @DisplayName("Mật khẩu dưới 8 ký tự trả về 400 Validation Error")
    void register_shortPassword_returns400() throws Exception {
        Map<String, Object> body = Map.of(
                "fullName", "Hoàng",
                "email", "hoang@example.com",
                "password", "1234567",
                "confirmPassword", "1234567"
        );

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.password").isNotEmpty());
    }

    @Test
    @DisplayName("Xác nhận mật khẩu không khớp trả về 400 Validation Error")
    void register_mismatchedConfirmPassword_returns400() throws Exception {
        Map<String, Object> body = Map.of(
                "fullName", "Hoàng",
                "email", "hoang@example.com",
                "password", "ExamplePassword123!",
                "confirmPassword", "WrongConfirm123!"
        );

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.confirmPassword").value("Mật khẩu xác nhận không khớp"));
    }

    @Test
    @DisplayName("Đăng nhập thành công, set HttpOnly cookie và truy cập /me")
    void login_success_andAccessMe() throws Exception {
        createUser("hoang@example.com", "0987654321", UserStatus.ACTIVE);

        Map<String, Object> loginBody = Map.of(
                "email", "hoang@example.com",
                "password", "ExamplePassword123!"
        );

        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginBody)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("HttpOnly")))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString(appProperties.getCookie().getName())))
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.data.user.email").value("hoang@example.com"))
                .andReturn();

        JsonNode json = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String accessToken = json.path("data").path("accessToken").asText();

        User updated = userRepository.findByEmail("hoang@example.com").orElseThrow();
        assertThat(updated.getLastLoginAt()).isNotNull();

        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value("hoang@example.com"))
                .andExpect(jsonPath("$.data.fullName").value("Vũ Đức Huy Hoàng"));
    }

    @Test
    @DisplayName("Đăng nhập sai mật khẩu trả 401 chung chung và khóa tạm 429 sau 5 lần sai")
    void login_wrongPassword_andRateLimit() throws Exception {
        createUser("hoang@example.com", "0987654321", UserStatus.ACTIVE);

        Map<String, Object> badLogin = Map.of(
                "email", "hoang@example.com",
                "password", "WrongPassword123!"
        );

        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/v1/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(badLogin)))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                    .andExpect(jsonPath("$.message").value("Email hoặc mật khẩu không chính xác"));
        }

        // 6th attempt must be rate-limited (429)
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badLogin)))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("TOO_MANY_REQUESTS"));
    }

    @Test
    @DisplayName("Đăng nhập tài khoản bị khóa trả về 403 ACCOUNT_LOCKED")
    void login_lockedAccount_returns403() throws Exception {
        createUser("locked@example.com", null, UserStatus.LOCKED);

        Map<String, Object> loginBody = Map.of(
                "email", "locked@example.com",
                "password", "ExamplePassword123!"
        );

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginBody)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
    }

    @Test
    @DisplayName("Truy cập /me không có token trả về 401 Unauthorized")
    void me_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    @DisplayName("Access Token hết hạn trả về 401 TOKEN_EXPIRED")
    void me_withExpiredAccessToken_returns401TokenExpired() throws Exception {
        User user = createUser("hoang@example.com", null, UserStatus.ACTIVE);

        String expiredToken = Jwts.builder()
                .subject(String.valueOf(user.getId()))
                .claim("email", user.getEmail())
                .claim("role", user.getRole().name())
                .issuedAt(Date.from(Instant.now().minusSeconds(120)))
                .expiration(Date.from(Instant.now().minusSeconds(60)))
                .signWith(Keys.hmacShaKeyFor(appProperties.getJwt().getSecret().getBytes(StandardCharsets.UTF_8)), Jwts.SIG.HS256)
                .compact();

        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expiredToken))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("TOKEN_EXPIRED"));
    }

    @Test
    @DisplayName("Refresh Token Rotation thành công và từ chối tái sử dụng token đã thu hồi")
    void refresh_rotationSuccess_andRejectsRevokedTokenReuse() throws Exception {
        createUser("hoang@example.com", "0987654321", UserStatus.ACTIVE);

        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "hoang@example.com",
                                "password", "ExamplePassword123!"
                        ))))
                .andExpect(status().isOk())
                .andReturn();

        String firstRefreshToken = extractCookieValue(loginResult, appProperties.getCookie().getName());
        assertThat(firstRefreshToken).isNotBlank();

        // First refresh succeeds and rotates cookie
        MvcResult refreshResult = mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(new Cookie(appProperties.getCookie().getName(), firstRefreshToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andReturn();

        String secondRefreshToken = extractCookieValue(refreshResult, appProperties.getCookie().getName());
        assertThat(secondRefreshToken).isNotBlank().isNotEqualTo(firstRefreshToken);

        // Reusing the first (now revoked) refresh token fails with 401 AND revokes all sessions
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(new Cookie(appProperties.getCookie().getName(), firstRefreshToken)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("REFRESH_TOKEN_INVALID"));

        // Second refresh token is also revoked due to reuse detection
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(new Cookie(appProperties.getCookie().getName(), secondRefreshToken)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("REFRESH_TOKEN_INVALID"));
    }

    @Test
    @DisplayName("Đăng xuất thu hồi Refresh Token và xóa cookie")
    void logout_revokesTokenAndClearsCookie() throws Exception {
        createUser("hoang@example.com", null, UserStatus.ACTIVE);

        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "hoang@example.com",
                                "password", "ExamplePassword123!"
                        ))))
                .andExpect(status().isOk())
                .andReturn();

        String refreshToken = extractCookieValue(loginResult, appProperties.getCookie().getName());

        mockMvc.perform(post("/api/v1/auth/logout")
                        .cookie(new Cookie(appProperties.getCookie().getName(), refreshToken)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("Max-Age=0")))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, not(containsString(refreshToken))))
                .andExpect(jsonPath("$.success").value(true));

        // Refreshing with logged-out token must fail
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .cookie(new Cookie(appProperties.getCookie().getName(), refreshToken)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("REFRESH_TOKEN_INVALID"));
    }

    private User createUser(String email, String phone, UserStatus status) {
        return userRepository.saveAndFlush(User.builder()
                .fullName("Vũ Đức Huy Hoàng")
                .email(email)
                .phone(phone)
                .passwordHash(passwordEncoder.encode("ExamplePassword123!"))
                .role(UserRole.OWNER)
                .status(status)
                .build());
    }

    private String extractCookieValue(MvcResult result, String cookieName) {
        String setCookie = result.getResponse().getHeader(HttpHeaders.SET_COOKIE);
        assertThat(setCookie).isNotNull();
        String prefix = cookieName + "=";
        int start = setCookie.indexOf(prefix);
        assertThat(start).isGreaterThanOrEqualTo(0);
        int end = setCookie.indexOf(';', start);
        return end > 0 ? setCookie.substring(start + prefix.length(), end) : setCookie.substring(start + prefix.length());
    }
}
