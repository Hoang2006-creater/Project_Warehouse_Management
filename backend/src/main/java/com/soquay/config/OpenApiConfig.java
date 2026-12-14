package com.soquay.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    private static final String BEARER_AUTH = "BearerAuth";

    @Bean
    public OpenAPI soQuayOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Sổ Quầy - Smart Inventory Management API")
                        .version("v1.0.0")
                        .description("REST API cho hệ thống quản lý bán hàng, kho hàng, thanh toán VietQR và AI — Giai đoạn 1: Authentication & User")
                        .contact(new Contact().name("Sổ Quầy Engineering")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_AUTH))
                .components(new Components()
                        .addSecuritySchemes(BEARER_AUTH, new SecurityScheme()
                                .name(BEARER_AUTH)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Nhập JWT Access Token (không cần tiền tố Bearer)")));
    }
}
