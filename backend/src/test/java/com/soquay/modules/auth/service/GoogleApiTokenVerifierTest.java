package com.soquay.modules.auth.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.config.AppProperties;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GoogleApiTokenVerifierTest {

    @Test
    @DisplayName("Từ chối khi Google Client ID chưa được cấu hình")
    void verify_missingClientId_throwsServiceUnavailable() {
        AppProperties props = new AppProperties();
        props.getGoogle().setClientId("");
        GoogleApiTokenVerifier verifier = new GoogleApiTokenVerifier(props);

        assertThatThrownBy(() -> verifier.verify("some.jwt.token"))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> {
                    AppException appEx = (AppException) ex;
                    assertThat(appEx.getStatus()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
                    assertThat(appEx.getErrorCode()).isEqualTo(ErrorCode.GOOGLE_NOT_CONFIGURED);
                });
    }

    @Test
    @DisplayName("Từ chối khi Google ID Token rỗng hoặc sai định dạng")
    void verify_blankOrMalformedToken_throwsUnauthorized() {
        AppProperties props = new AppProperties();
        props.getGoogle().setClientId("test-client-id.apps.googleusercontent.com");
        GoogleApiTokenVerifier verifier = new GoogleApiTokenVerifier(props);

        assertThatThrownBy(() -> verifier.verify("   "))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> {
                    AppException appEx = (AppException) ex;
                    assertThat(appEx.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(appEx.getErrorCode()).isEqualTo(ErrorCode.GOOGLE_TOKEN_INVALID);
                });

        assertThatThrownBy(() -> verifier.verify("not-a-valid-jwt"))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> {
                    AppException appEx = (AppException) ex;
                    assertThat(appEx.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(appEx.getErrorCode()).isEqualTo(ErrorCode.GOOGLE_TOKEN_INVALID);
                });
    }
}
