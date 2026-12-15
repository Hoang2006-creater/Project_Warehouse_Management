package com.soquay.modules.auth.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.common.util.TokenHashUtil;
import com.soquay.config.AppProperties;
import com.soquay.modules.auth.dto.request.GoogleLinkRequest;
import com.soquay.modules.auth.dto.request.GoogleLoginRequest;
import com.soquay.modules.auth.dto.request.LoginRequest;
import com.soquay.modules.auth.dto.request.RegisterRequest;
import com.soquay.modules.auth.dto.response.AuthResponse;
import com.soquay.modules.auth.dto.response.GoogleNonceResponse;
import com.soquay.modules.auth.service.AuthResult;
import com.soquay.modules.auth.service.AuthService;
import com.soquay.modules.auth.service.GoogleAuthService;
import com.soquay.modules.user.dto.UserResponse;
import com.soquay.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@Tag(name = "Authentication", description = "Đăng ký, đăng nhập, làm mới phiên và đăng xuất")
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final GoogleAuthService googleAuthService;
    private final AppProperties appProperties;

    @Operation(summary = "Đăng ký tài khoản chủ cửa hàng mới")
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserResponse>> register(@Valid @RequestBody RegisterRequest request) {
        UserResponse user = authService.register(request);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đăng ký tài khoản thành công", user));
    }

    @Operation(summary = "Đăng nhập bằng email và mật khẩu")
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        AuthResult result = authService.login(request, resolveClientIp(httpRequest));
        ResponseCookie cookie = buildRefreshCookie(result.refreshToken());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.ok("Đăng nhập thành công", result.response()));
    }

    @Operation(summary = "Tạo nonce dùng một lần cho luồng đăng nhập Google Identity Services")
    @GetMapping("/google/nonce")
    public ResponseEntity<ApiResponse<GoogleNonceResponse>> googleNonce() {
        String rawNonce = googleAuthService.issueNonce();
        long expiresIn = appProperties.getGoogle().getNonceExpirationSeconds();
        ResponseCookie nonceCookie = buildGoogleNonceCookie(TokenHashUtil.sha256Hex(rawNonce), expiresIn);

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, nonceCookie.toString())
                .body(ApiResponse.ok("Khởi tạo phiên xác thực Google thành công", new GoogleNonceResponse(rawNonce, expiresIn)));
    }

    @Operation(summary = "Đăng nhập hoặc đăng ký bằng Google Identity Services (ID Token)")
    @PostMapping("/google")
    public ResponseEntity<ApiResponse<AuthResponse>> googleLogin(
            @Valid @RequestBody GoogleLoginRequest request,
            HttpServletRequest httpRequest
    ) {
        String nonceCookieHash = extractCookieValue(httpRequest, appProperties.getGoogle().getNonceCookieName());
        AuthResult result = googleAuthService.authenticateWithGoogle(request.idToken(), nonceCookieHash);
        ResponseCookie refreshCookie = buildRefreshCookie(result.refreshToken());
        ResponseCookie clearNonceCookie = clearGoogleNonceCookie();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie.toString())
                .header(HttpHeaders.SET_COOKIE, clearNonceCookie.toString())
                .body(ApiResponse.ok("Đăng nhập bằng Google thành công", result.response()));
    }

    @Operation(summary = "Xác thực mật khẩu tài khoản hiện có để liên kết Google")
    @PostMapping("/google/link")
    public ResponseEntity<ApiResponse<AuthResponse>> googleLink(
            @Valid @RequestBody GoogleLinkRequest request,
            HttpServletRequest httpRequest
    ) {
        AuthResult result = googleAuthService.linkGoogleAccount(request, resolveClientIp(httpRequest));
        ResponseCookie refreshCookie = buildRefreshCookie(result.refreshToken());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie.toString())
                .body(ApiResponse.ok("Liên kết và đăng nhập bằng Google thành công", result.response()));
    }

    @Operation(summary = "Làm mới Access Token bằng Refresh Token Cookie (có rotation)")
    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(HttpServletRequest httpRequest) {
        String rawRefreshToken = extractRefreshTokenCookie(httpRequest);
        AuthResult result = authService.refresh(rawRefreshToken);
        ResponseCookie rotatedCookie = buildRefreshCookie(result.refreshToken());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, rotatedCookie.toString())
                .body(ApiResponse.ok("Làm mới phiên đăng nhập thành công", result.response()));
    }

    @Operation(summary = "Đăng xuất và thu hồi Refresh Token")
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(HttpServletRequest httpRequest) {
        String rawRefreshToken = extractRefreshTokenCookie(httpRequest);
        authService.logout(rawRefreshToken);
        ResponseCookie expiredCookie = clearRefreshCookie();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, expiredCookie.toString())
                .body(ApiResponse.ok("Đăng xuất thành công"));
    }

    @Operation(summary = "Lấy thông tin tài khoản hiện tại")
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> me(@AuthenticationPrincipal UserPrincipal principal) {
        UserResponse user = authService.getCurrentUser(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok("Lấy thông tin tài khoản thành công", user));
    }

    private ResponseCookie buildRefreshCookie(String rawRefreshToken) {
        long maxAgeSeconds = appProperties.getJwt().getRefreshExpirationMs() / 1000L;
        return ResponseCookie.from(appProperties.getCookie().getName(), rawRefreshToken)
                .httpOnly(true)
                .secure(appProperties.getCookie().isSecure())
                .sameSite(appProperties.getCookie().getSameSite())
                .path(appProperties.getCookie().getPath())
                .maxAge(Duration.ofSeconds(maxAgeSeconds))
                .build();
    }

    private ResponseCookie clearRefreshCookie() {
        return ResponseCookie.from(appProperties.getCookie().getName(), "")
                .httpOnly(true)
                .secure(appProperties.getCookie().isSecure())
                .sameSite(appProperties.getCookie().getSameSite())
                .path(appProperties.getCookie().getPath())
                .maxAge(Duration.ZERO)
                .build();
    }

    private ResponseCookie buildGoogleNonceCookie(String nonceHash, long maxAgeSeconds) {
        return ResponseCookie.from(appProperties.getGoogle().getNonceCookieName(), nonceHash)
                .httpOnly(true)
                .secure(appProperties.getCookie().isSecure())
                .sameSite(appProperties.getCookie().getSameSite())
                .path(appProperties.getCookie().getPath())
                .maxAge(Duration.ofSeconds(maxAgeSeconds))
                .build();
    }

    private ResponseCookie clearGoogleNonceCookie() {
        return ResponseCookie.from(appProperties.getGoogle().getNonceCookieName(), "")
                .httpOnly(true)
                .secure(appProperties.getCookie().isSecure())
                .sameSite(appProperties.getCookie().getSameSite())
                .path(appProperties.getCookie().getPath())
                .maxAge(Duration.ZERO)
                .build();
    }

    private String extractRefreshTokenCookie(HttpServletRequest request) {
        return extractCookieValue(request, appProperties.getCookie().getName());
    }

    private String extractCookieValue(HttpServletRequest request, String cookieName) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (cookieName.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
