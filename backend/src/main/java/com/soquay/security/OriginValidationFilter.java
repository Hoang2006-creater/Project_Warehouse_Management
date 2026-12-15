package com.soquay.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.soquay.common.constant.ErrorCode;
import com.soquay.common.dto.ApiResponse;
import com.soquay.config.AppProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;

/**
 * Protects cookie-authenticated state-changing endpoints (/auth/refresh, /auth/logout)
 * against cross-site request forgery by validating Origin/Referer headers against
 * configured allowed origins when present.
 */
@Component
@RequiredArgsConstructor
public class OriginValidationFilter extends OncePerRequestFilter {

    private static final Set<String> COOKIE_PROTECTED_PATHS = Set.of(
            "/api/v1/auth/refresh",
            "/api/v1/auth/logout",
            "/api/v1/auth/google",
            "/api/v1/auth/google/link"
    );

    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;

    @Override
    protected boolean shouldNotFilter(@NonNull HttpServletRequest request) {
        return !"POST".equalsIgnoreCase(request.getMethod())
                || !COOKIE_PROTECTED_PATHS.contains(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {

        String origin = request.getHeader(HttpHeaders.ORIGIN);
        String referer = request.getHeader(HttpHeaders.REFERER);

        String sourceOrigin = resolveSourceOrigin(origin, referer);
        if (sourceOrigin != null && !isAllowedOrigin(sourceOrigin, request)) {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            objectMapper.writeValue(
                    response.getWriter(),
                    ApiResponse.error(ErrorCode.FORBIDDEN, "Yêu cầu bị từ chối do nguồn truy cập không hợp lệ")
            );
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String resolveSourceOrigin(String origin, String referer) {
        if (origin != null && !origin.isBlank() && !"null".equalsIgnoreCase(origin)) {
            return normalizeOrigin(origin);
        }
        if (referer != null && !referer.isBlank()) {
            return normalizeOrigin(referer);
        }
        return null;
    }

    private boolean isAllowedOrigin(String sourceOrigin, HttpServletRequest request) {
        List<String> allowedOrigins = appProperties.getCors().getAllowedOrigins();
        if (allowedOrigins != null) {
            for (String allowed : allowedOrigins) {
                if (sourceOrigin.equalsIgnoreCase(normalizeOrigin(allowed))) {
                    return true;
                }
            }
        }
        // Also allow same-origin requests (e.g., through reverse proxy / Swagger UI)
        String serverOrigin = buildRequestOrigin(request);
        return sourceOrigin.equalsIgnoreCase(serverOrigin);
    }

    private String normalizeOrigin(String url) {
        try {
            URI uri = URI.create(url.trim());
            if (uri.getScheme() == null || uri.getHost() == null) {
                return url.trim();
            }
            int port = uri.getPort();
            boolean isDefaultPort = ("http".equalsIgnoreCase(uri.getScheme()) && port == 80)
                    || ("https".equalsIgnoreCase(uri.getScheme()) && port == 443)
                    || port == -1;
            return isDefaultPort
                    ? uri.getScheme().toLowerCase() + "://" + uri.getHost().toLowerCase()
                    : uri.getScheme().toLowerCase() + "://" + uri.getHost().toLowerCase() + ":" + port;
        } catch (IllegalArgumentException ex) {
            return url.trim();
        }
    }

    private String buildRequestOrigin(HttpServletRequest request) {
        String scheme = request.getScheme();
        String host = request.getServerName();
        int port = request.getServerPort();
        boolean isDefault = ("http".equalsIgnoreCase(scheme) && port == 80)
                || ("https".equalsIgnoreCase(scheme) && port == 443);
        return isDefault
                ? scheme.toLowerCase() + "://" + host.toLowerCase()
                : scheme.toLowerCase() + "://" + host.toLowerCase() + ":" + port;
    }
}
