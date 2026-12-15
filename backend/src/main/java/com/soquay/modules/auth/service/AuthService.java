package com.soquay.modules.auth.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.common.util.TokenHashUtil;
import com.soquay.modules.auth.dto.request.LoginRequest;
import com.soquay.modules.auth.dto.request.RegisterRequest;
import com.soquay.modules.auth.dto.response.AuthResponse;
import com.soquay.modules.auth.entity.RefreshToken;
import com.soquay.modules.auth.repository.RefreshTokenRepository;
import com.soquay.modules.user.dto.UserResponse;
import com.soquay.modules.user.entity.User;
import com.soquay.modules.user.enums.UserRole;
import com.soquay.modules.user.enums.UserStatus;
import com.soquay.modules.user.mapper.UserMapper;
import com.soquay.modules.user.repository.UserRepository;
import com.soquay.security.LoginRateLimiter;
import com.soquay.security.UserPrincipal;
import com.soquay.security.jwt.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private static final Pattern PHONE_PATTERN = Pattern.compile("^(0|\\+84)[0-9]{9,10}$");

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final LoginRateLimiter loginRateLimiter;

    @Transactional
    public UserResponse register(RegisterRequest request) {
        String fullName = request.fullName().trim();
        if (fullName.length() < 2 || fullName.length() > 100) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Dữ liệu không hợp lệ",
                    Map.of("fullName", "Họ và tên phải từ 2 đến 100 ký tự"));
        }

        String normalizedEmail = normalizeEmail(request.email());
        String normalizedPhone = normalizePhone(request.phone());

        if (normalizedPhone != null && !PHONE_PATTERN.matcher(normalizedPhone).matches()) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Dữ liệu không hợp lệ",
                    Map.of("phone", "Số điện thoại không đúng định dạng (VD: 0987654321 hoặc +84987654321)"));
        }

        if (!request.password().equals(request.confirmPassword())) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Dữ liệu không hợp lệ",
                    Map.of("confirmPassword", "Mật khẩu xác nhận không khớp"));
        }

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.EMAIL_ALREADY_EXISTS,
                    "Email đã được sử dụng",
                    Map.of("email", "Email đã được sử dụng"));
        }

        if (normalizedPhone != null && userRepository.existsByPhone(normalizedPhone)) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.PHONE_ALREADY_EXISTS,
                    "Số điện thoại đã được sử dụng",
                    Map.of("phone", "Số điện thoại đã được sử dụng"));
        }

        User user = User.builder()
                .fullName(fullName)
                .email(normalizedEmail)
                .phone(normalizedPhone)
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(UserRole.OWNER)
                .status(UserStatus.ACTIVE)
                .build();

        User saved = userRepository.saveAndFlush(user);
        log.info("Registered new OWNER account with id={}", saved.getId());
        return userMapper.toResponse(saved);
    }

    @Transactional
    public AuthResult login(LoginRequest request, String clientIp) {
        String normalizedEmail = normalizeEmail(request.email());
        String rateLimitKey = normalizedEmail + "|" + (clientIp == null ? "unknown" : clientIp);

        if (loginRateLimiter.isBlocked(rateLimitKey)) {
            throw new AppException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    ErrorCode.TOO_MANY_REQUESTS,
                    "Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút.");
        }

        // Safely handle Google-only accounts whose password_hash is NULL
        userRepository.findByEmail(normalizedEmail).ifPresent(existingUser -> {
            if (existingUser.getStatus() == UserStatus.LOCKED) {
                throw new AppException(
                        HttpStatus.FORBIDDEN,
                        ErrorCode.ACCOUNT_LOCKED,
                        "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ bộ phận hỗ trợ.");
            }
            if (existingUser.getStatus() != UserStatus.ACTIVE) {
                throw new AppException(
                        HttpStatus.FORBIDDEN,
                        ErrorCode.ACCOUNT_INACTIVE,
                        "Tài khoản của bạn chưa được kích hoạt hoặc đã tạm ngưng.");
            }
            if (existingUser.getPasswordHash() == null || existingUser.getPasswordHash().isBlank()) {
                loginRateLimiter.recordFailure(rateLimitKey);
                throw new AppException(
                        HttpStatus.UNAUTHORIZED,
                        ErrorCode.INVALID_CREDENTIALS,
                        "Tài khoản này đăng nhập bằng Google. Vui lòng chọn 'Tiếp tục với Google'.");
            }
        });

        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
            );
        } catch (LockedException ex) {
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.ACCOUNT_LOCKED,
                    "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ bộ phận hỗ trợ.");
        } catch (DisabledException ex) {
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.ACCOUNT_INACTIVE,
                    "Tài khoản của bạn chưa được kích hoạt hoặc đã tạm ngưng.");
        } catch (BadCredentialsException ex) {
            loginRateLimiter.recordFailure(rateLimitKey);
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.INVALID_CREDENTIALS,
                    "Email hoặc mật khẩu không chính xác");
        } catch (AuthenticationException ex) {
            loginRateLimiter.recordFailure(rateLimitKey);
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.INVALID_CREDENTIALS,
                    "Email hoặc mật khẩu không chính xác");
        }

        loginRateLimiter.reset(rateLimitKey);

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new AppException(
                        HttpStatus.UNAUTHORIZED,
                        ErrorCode.UNAUTHORIZED,
                        "Không thể xác thực thông tin tài khoản"));

        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        return issueTokens(user);
    }

    @Transactional(noRollbackFor = AppException.class)
    public AuthResult refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.REFRESH_TOKEN_INVALID,
                    "Không tìm thấy phiên đăng nhập, vui lòng đăng nhập lại");
        }

        String tokenHash = TokenHashUtil.sha256Hex(rawRefreshToken);
        RefreshToken existingToken = refreshTokenRepository.findByTokenHashWithUser(tokenHash)
                .orElseThrow(() -> new AppException(
                        HttpStatus.UNAUTHORIZED,
                        ErrorCode.REFRESH_TOKEN_INVALID,
                        "Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại"));

        Instant now = Instant.now();

        if (existingToken.isRevoked()) {
            // Reuse detection: revoke all active sessions for this user
            refreshTokenRepository.revokeAllActiveByUserId(existingToken.getUser().getId(), now);
            log.warn("Detected revoked refresh token reuse for userId={}; revoked all sessions",
                    existingToken.getUser().getId());
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.REFRESH_TOKEN_INVALID,
                    "Phiên đăng nhập đã bị thu hồi, vui lòng đăng nhập lại");
        }

        if (existingToken.isExpired(now)) {
            existingToken.setRevokedAt(now);
            refreshTokenRepository.save(existingToken);
            throw new AppException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.TOKEN_EXPIRED,
                    "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại");
        }

        User user = existingToken.getUser();
        if (user.getStatus() == UserStatus.LOCKED) {
            refreshTokenRepository.revokeAllActiveByUserId(user.getId(), now);
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.ACCOUNT_LOCKED,
                    "Tài khoản của bạn đã bị khóa");
        }
        if (user.getStatus() != UserStatus.ACTIVE) {
            refreshTokenRepository.revokeAllActiveByUserId(user.getId(), now);
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.ACCOUNT_INACTIVE,
                    "Tài khoản không ở trạng thái hoạt động");
        }

        // Rotate refresh token
        existingToken.setRevokedAt(now);
        refreshTokenRepository.save(existingToken);

        return issueTokens(user);
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        String tokenHash = TokenHashUtil.sha256Hex(rawRefreshToken);
        refreshTokenRepository.findByTokenHashWithUser(tokenHash).ifPresent(token -> {
            if (!token.isRevoked()) {
                token.setRevokedAt(Instant.now());
                refreshTokenRepository.save(token);
            }
        });
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.UNAUTHORIZED,
                        ErrorCode.UNAUTHORIZED,
                        "Không tìm thấy thông tin người dùng"));
        return userMapper.toResponse(user);
    }

    AuthResult issueTokens(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String rawRefreshToken = jwtService.generateRefreshTokenValue();
        Instant now = Instant.now();

        RefreshToken refreshTokenEntity = RefreshToken.builder()
                .user(user)
                .tokenHash(TokenHashUtil.sha256Hex(rawRefreshToken))
                .expiresAt(now.plusMillis(jwtService.getRefreshTokenExpirationMs()))
                .createdAt(now)
                .build();
        refreshTokenRepository.save(refreshTokenEntity);

        AuthResponse response = new AuthResponse(
                accessToken,
                "Bearer",
                jwtService.getAccessTokenExpirationSeconds(),
                userMapper.toResponse(user)
        );
        return new AuthResult(response, rawRefreshToken);
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizePhone(String phone) {
        if (phone == null) {
            return null;
        }
        String cleaned = phone.replaceAll("[\\s\\-.]", "").trim();
        return cleaned.isEmpty() ? null : cleaned;
    }
}
