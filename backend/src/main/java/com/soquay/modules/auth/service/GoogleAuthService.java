package com.soquay.modules.auth.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.modules.auth.dto.request.GoogleLinkRequest;
import com.soquay.modules.auth.entity.UserIdentity;
import com.soquay.modules.auth.enums.AuthProvider;
import com.soquay.modules.auth.repository.UserIdentityRepository;
import com.soquay.modules.user.entity.User;
import com.soquay.modules.user.enums.UserRole;
import com.soquay.modules.user.enums.UserStatus;
import com.soquay.modules.user.repository.UserRepository;
import com.soquay.security.LoginRateLimiter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class GoogleAuthService {

    private final GoogleTokenVerifier googleTokenVerifier;
    private final GoogleNonceStore googleNonceStore;
    private final UserIdentityRepository userIdentityRepository;
    private final UserRepository userRepository;
    private final AuthService authService;
    private final PasswordEncoder passwordEncoder;
    private final LoginRateLimiter loginRateLimiter;

    public String issueNonce() {
        return googleNonceStore.issueNonce();
    }

    @Transactional
    public AuthResult authenticateWithGoogle(String idToken, String nonceCookieHash) {
        GoogleUserInfo googleUser = googleTokenVerifier.verify(idToken);

        if (!googleUser.emailVerified()) {
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.GOOGLE_EMAIL_NOT_VERIFIED,
                    "Email Google của bạn chưa được xác minh");
        }

        if (!googleNonceStore.consumeAndValidateNonce(googleUser.nonce(), nonceCookieHash)) {
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.GOOGLE_NONCE_INVALID,
                    "Phiên xác thực Google không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.");
        }

        String sub = googleUser.sub().trim();
        String normalizedEmail = googleUser.email().trim().toLowerCase(Locale.ROOT);
        String sanitizedAvatar = sanitizeAvatarUrl(googleUser.picture());

        // Case 1: Google account is already linked via (GOOGLE, sub)
        Optional<UserIdentity> existingIdentity = userIdentityRepository
                .findByProviderAndProviderUserIdWithUser(AuthProvider.GOOGLE, sub);
        if (existingIdentity.isPresent()) {
            User user = existingIdentity.get().getUser();
            assertUserActive(user);

            user.setLastLoginAt(Instant.now());
            if ((user.getAvatarUrl() == null || user.getAvatarUrl().isBlank()) && sanitizedAvatar != null) {
                user.setAvatarUrl(sanitizedAvatar);
            }
            userRepository.save(user);

            log.info("Google login succeeded for linked userId={}", user.getId());
            return authService.issueTokens(user);
        }

        // Case 3: Email already exists in users table but is NOT linked to this Google account
        Optional<User> existingUserByEmail = userRepository.findByEmail(normalizedEmail);
        if (existingUserByEmail.isPresent()) {
            User existingUser = existingUserByEmail.get();
            assertUserActive(existingUser);

            String linkToken = googleNonceStore.issueLinkToken(
                    existingUser.getId(),
                    existingUser.getEmail(),
                    sub,
                    sanitizedAvatar
            );
            log.info("Google login requires password verification to link existing userId={}", existingUser.getId());
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.GOOGLE_LINK_REQUIRED,
                    "Email này đã được đăng ký bằng mật khẩu. Vui lòng nhập mật khẩu hiện tại để xác thực và liên kết tài khoản Google.",
                    Map.of("linkToken", linkToken, "email", existingUser.getEmail())
            );
        }

        // Case 2: Brand-new Google account -> auto-create OWNER account (passwordHash = null)
        Instant now = Instant.now();
        User newUser = User.builder()
                .fullName(resolveFullName(googleUser.name(), normalizedEmail))
                .email(normalizedEmail)
                .passwordHash(null)
                .avatarUrl(sanitizedAvatar)
                .role(UserRole.OWNER)
                .status(UserStatus.ACTIVE)
                .lastLoginAt(now)
                .build();

        User savedUser = userRepository.saveAndFlush(newUser);

        UserIdentity identity = UserIdentity.builder()
                .user(savedUser)
                .provider(AuthProvider.GOOGLE)
                .providerUserId(sub)
                .createdAt(now)
                .build();
        userIdentityRepository.saveAndFlush(identity);

        log.info("Registered and logged in new Google OWNER account userId={}", savedUser.getId());
        return authService.issueTokens(savedUser);
    }

    @Transactional
    public AuthResult linkGoogleAccount(GoogleLinkRequest request, String clientIp) {
        GoogleNonceStore.PendingGoogleLink pending = googleNonceStore.getValidLink(request.linkToken())
                .orElseThrow(() -> new AppException(
                        HttpStatus.UNAUTHORIZED,
                        ErrorCode.GOOGLE_LINK_TOKEN_INVALID,
                        "Phiên liên kết Google đã hết hạn hoặc không hợp lệ. Vui lòng nhấn 'Tiếp tục với Google' lại."));

        String rateLimitKey = pending.email() + "|" + (clientIp == null ? "unknown" : clientIp);
        if (loginRateLimiter.isBlocked(rateLimitKey)) {
            throw new AppException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    ErrorCode.TOO_MANY_REQUESTS,
                    "Bạn đã nhập sai mật khẩu quá nhiều lần. Vui lòng thử lại sau ít phút.");
        }

        User user = userRepository.findById(pending.userId())
                .orElseThrow(() -> new AppException(
                        HttpStatus.UNAUTHORIZED,
                        ErrorCode.UNAUTHORIZED,
                        "Không tìm thấy tài khoản cần liên kết"));

        assertUserActive(user);

        if (user.getPasswordHash() == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            loginRateLimiter.recordFailure(rateLimitKey);
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.INVALID_CREDENTIALS,
                    "Mật khẩu không chính xác");
        }

        // Atomically consume the one-time link token after password verification succeeds
        GoogleNonceStore.PendingGoogleLink consumed = googleNonceStore.consumeLink(request.linkToken())
                .orElseThrow(() -> new AppException(
                        HttpStatus.UNAUTHORIZED,
                        ErrorCode.GOOGLE_LINK_TOKEN_INVALID,
                        "Phiên liên kết Google đã được sử dụng hoặc đã hết hạn."));

        loginRateLimiter.reset(rateLimitKey);

        if (!userIdentityRepository.existsByUserIdAndProvider(user.getId(), AuthProvider.GOOGLE)) {
            UserIdentity identity = UserIdentity.builder()
                    .user(user)
                    .provider(AuthProvider.GOOGLE)
                    .providerUserId(consumed.providerUserId())
                    .createdAt(Instant.now())
                    .build();
            userIdentityRepository.saveAndFlush(identity);
        }

        user.setLastLoginAt(Instant.now());
        if ((user.getAvatarUrl() == null || user.getAvatarUrl().isBlank()) && consumed.picture() != null) {
            user.setAvatarUrl(consumed.picture());
        }
        userRepository.save(user);

        log.info("Successfully verified password and linked Google account for userId={}", user.getId());
        return authService.issueTokens(user);
    }

    private void assertUserActive(User user) {
        if (user.getStatus() == UserStatus.LOCKED) {
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.ACCOUNT_LOCKED,
                    "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ bộ phận hỗ trợ.");
        }
        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.ACCOUNT_INACTIVE,
                    "Tài khoản của bạn chưa được kích hoạt hoặc đã tạm ngưng.");
        }
    }

    private String resolveFullName(String googleName, String email) {
        String candidate = (googleName != null && !googleName.isBlank())
                ? googleName.trim()
                : email.substring(0, email.indexOf('@'));
        if (candidate.length() > 100) {
            candidate = candidate.substring(0, 100).trim();
        }
        if (candidate.length() < 2) {
            candidate = "Người dùng Sổ Quầy";
        }
        return candidate;
    }

    private String sanitizeAvatarUrl(String picture) {
        if (picture == null || picture.isBlank()) {
            return null;
        }
        String trimmed = picture.trim();
        if (trimmed.length() > 500) {
            return null;
        }
        return trimmed;
    }
}
