package com.soquay.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private Jwt jwt = new Jwt();
    private Cookie cookie = new Cookie();
    private Cors cors = new Cors();
    private RateLimit rateLimit = new RateLimit();
    private Google google = new Google();

    @Getter
    @Setter
    public static class Jwt {
        private String secret;
        private long accessExpirationMs = 900_000L;
        private long refreshExpirationMs = 604_800_000L;
    }

    @Getter
    @Setter
    public static class Cookie {
        private String name = "so_quay_refresh_token";
        private String path = "/api/v1/auth";
        private boolean secure = false;
        private String sameSite = "Lax";
    }

    @Getter
    @Setter
    public static class Cors {
        private List<String> allowedOrigins = new ArrayList<>();
    }

    @Getter
    @Setter
    public static class RateLimit {
        private int loginMaxAttempts = 5;
        private int loginWindowMinutes = 15;
    }

    @Getter
    @Setter
    public static class Google {
        private String clientId;
        private String nonceCookieName = "so_quay_google_nonce";
        private long nonceExpirationSeconds = 300L;
        private long linkTokenExpirationSeconds = 300L;
    }
}
