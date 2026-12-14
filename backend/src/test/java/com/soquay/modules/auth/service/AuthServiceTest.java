package com.soquay.modules.auth.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.modules.auth.dto.request.LoginRequest;
import com.soquay.modules.auth.dto.request.RegisterRequest;
import com.soquay.modules.auth.entity.RefreshToken;
import com.soquay.modules.auth.repository.RefreshTokenRepository;
import com.soquay.modules.user.dto.UserResponse;
import com.soquay.modules.user.entity.User;
import com.soquay.modules.user.enums.UserRole;
import com.soquay.modules.user.enums.UserStatus;
import com.soquay.modules.user.mapper.UserMapper;
import com.soquay.modules.user.repository.UserRepository;
import com.soquay.security.LoginRateLimiter;
import com.soquay.security.jwt.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private UserMapper userMapper;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private JwtService jwtService;
    @Mock
    private LoginRateLimiter loginRateLimiter;

    @InjectMocks
    private AuthService authService;

    @Test
    void register_shouldNormalizeEmailAndEncodePasswordWithOwnerRole() {
        RegisterRequest req = new RegisterRequest(
                "  Vũ Đức Huy Hoàng  ",
                "  Hoang@Example.COM ",
                "0987 654 321",
                "ExamplePassword123!",
                "ExamplePassword123!"
        );

        when(userRepository.existsByEmail("hoang@example.com")).thenReturn(false);
        when(userRepository.existsByPhone("0987654321")).thenReturn(false);
        when(passwordEncoder.encode("ExamplePassword123!")).thenReturn("$2a$10$hashed");
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });
        when(userMapper.toResponse(any(User.class))).thenReturn(
                new UserResponse(1L, "Vũ Đức Huy Hoàng", "hoang@example.com", "0987654321",
                        null, UserRole.OWNER, UserStatus.ACTIVE, Instant.now(), null)
        );

        UserResponse response = authService.register(req);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).saveAndFlush(captor.capture());
        User saved = captor.getValue();

        assertThat(saved.getEmail()).isEqualTo("hoang@example.com");
        assertThat(saved.getPhone()).isEqualTo("0987654321");
        assertThat(saved.getFullName()).isEqualTo("Vũ Đức Huy Hoàng");
        assertThat(saved.getPasswordHash()).isEqualTo("$2a$10$hashed");
        assertThat(saved.getRole()).isEqualTo(UserRole.OWNER);
        assertThat(saved.getStatus()).isEqualTo(UserStatus.ACTIVE);
        assertThat(response.role()).isEqualTo(UserRole.OWNER);
    }

    @Test
    void register_shouldThrow400WhenConfirmPasswordDoesNotMatch() {
        RegisterRequest req = new RegisterRequest(
                "Vũ Đức Huy Hoàng",
                "hoang@example.com",
                null,
                "ExamplePassword123!",
                "DifferentPassword123!"
        );

        assertThatThrownBy(() -> authService.register(req))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> {
                    AppException appEx = (AppException) ex;
                    assertThat(appEx.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(appEx.getErrorCode()).isEqualTo(ErrorCode.VALIDATION_ERROR);
                    assertThat(appEx.getErrors()).containsKey("confirmPassword");
                });
    }

    @Test
    void login_shouldThrow429WhenRateLimited() {
        LoginRequest req = new LoginRequest("hoang@example.com", "WrongPass123!");
        when(loginRateLimiter.isBlocked("hoang@example.com|127.0.0.1")).thenReturn(true);

        assertThatThrownBy(() -> authService.login(req, "127.0.0.1"))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> {
                    AppException appEx = (AppException) ex;
                    assertThat(appEx.getStatus()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
                    assertThat(appEx.getErrorCode()).isEqualTo(ErrorCode.TOO_MANY_REQUESTS);
                });
    }

    @Test
    void refresh_shouldRevokeAllUserSessionsWhenReusingRevokedToken() {
        User owner = User.builder()
                .id(42L)
                .email("hoang@example.com")
                .role(UserRole.OWNER)
                .status(UserStatus.ACTIVE)
                .build();

        RefreshToken revokedToken = RefreshToken.builder()
                .id(10L)
                .user(owner)
                .tokenHash("hash")
                .expiresAt(Instant.now().plusSeconds(3600))
                .revokedAt(Instant.now().minusSeconds(60))
                .build();

        when(refreshTokenRepository.findByTokenHashWithUser(anyString())).thenReturn(Optional.of(revokedToken));

        assertThatThrownBy(() -> authService.refresh("raw-reused-token"))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> {
                    AppException appEx = (AppException) ex;
                    assertThat(appEx.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(appEx.getErrorCode()).isEqualTo(ErrorCode.REFRESH_TOKEN_INVALID);
                });

        verify(refreshTokenRepository).revokeAllActiveByUserId(eq(42L), any(Instant.class));
    }
}
