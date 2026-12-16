package com.soquay.modules.store;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.soquay.modules.auth.repository.RefreshTokenRepository;
import com.soquay.modules.auth.repository.UserIdentityRepository;
import com.soquay.modules.businesstype.repository.BusinessTypeRepository;
import com.soquay.modules.category.repository.CategoryRepository;
import com.soquay.modules.product.repository.ProductRepository;
import com.soquay.modules.store.repository.StoreRepository;
import com.soquay.modules.unit.repository.UnitRepository;
import com.soquay.modules.user.repository.UserRepository;
import com.soquay.security.LoginRateLimiter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StoreAndCatalogIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private StoreRepository storeRepository;

    @Autowired
    private BusinessTypeRepository businessTypeRepository;

    @Autowired
    private UnitRepository unitRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private UserIdentityRepository userIdentityRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private LoginRateLimiter loginRateLimiter;

    @BeforeEach
    @AfterEach
    void cleanDatabase() {
        productRepository.deleteAll();
        categoryRepository.deleteAll();
        storeRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        userIdentityRepository.deleteAll();
        userRepository.deleteAll();
        loginRateLimiter.clearAll();
    }

    private String registerAndLogin(String fullName, String email, String phone) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", fullName,
                                "email", email,
                                "phone", phone,
                                "password", "StrongPass123!",
                                "confirmPassword", "StrongPass123!"
                        ))))
                .andExpect(status().isCreated());

        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "StrongPass123!"
                        ))))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode root = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        return root.path("data").path("accessToken").asText();
    }

    @Test
    @DisplayName("Seed V5 nạp đủ 11 loại hình kinh doanh, 20 đơn vị tính và danh mục gợi ý")
    void seedData_businessTypesUnitsAndSuggestedCategories_available() throws Exception {
        String token = registerAndLogin("Chủ Quầy Seed", "seed@example.com", "0901000001");

        MvcResult btRes = mockMvc.perform(get("/api/v1/business-types")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(11))
                .andReturn();

        Long coffeeId = businessTypeRepository.findByCode("COFFEE").orElseThrow().getId();
        mockMvc.perform(get("/api/v1/business-types/" + coffeeId + "/suggested-categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(7))
                .andExpect(jsonPath("$.data[0].name").value("Cà phê"));

        mockMvc.perform(get("/api/v1/units")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(20));

        assertThat(btRes.getResponse().getContentAsString()).contains("GIO_CHA");
    }

    @Test
    @DisplayName("E2E Kịch bản 1, 2, 3: Onboarding không trùng cửa hàng, sản phẩm trùng giá, cách ly đa cửa hàng")
    void fullE2e_multiTenantIsolationAndDuplicatePricing() throws Exception {
        Long coffeeBtId = businessTypeRepository.findByCode("COFFEE").orElseThrow().getId();
        Long gioChaBtId = businessTypeRepository.findByCode("GIO_CHA").orElseThrow().getId();
        Long lyUnitId = unitRepository.findAll().stream()
                .filter(u -> "LY".equals(u.getCode())).findFirst().orElseThrow().getId();
        Long kgUnitId = unitRepository.findAll().stream()
                .filter(u -> "KILOGRAM".equals(u.getCode())).findFirst().orElseThrow().getId();

        // ===== KỊCH BẢN 1: Tài khoản A — Cà phê Mộc =====
        String tokenA = registerAndLogin("Nguyễn Văn A", "owner.a@example.com", "0902000001");

        // Initial onboarding status: no store yet
        mockMvc.perform(get("/api/v1/onboarding/status")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.hasStore").value(false))
                .andExpect(jsonPath("$.data.onboardingCompleted").value(false))
                .andExpect(jsonPath("$.data.currentStep").value("STORE_INFO"));

        // Step 1: Save store info (send twice to verify idempotency -> no duplicate store!)
        Map<String, Object> storeAReq = Map.of(
                "name", "Cà phê Mộc",
                "phone", "0902000001",
                "email", "moc@example.com",
                "address", "12 Nguyễn Huệ, Quận 1, TP.HCM",
                "description", "Cà phê rang xay nguyên chất"
        );
        mockMvc.perform(put("/api/v1/onboarding/store")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(storeAReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.currentStep").value("BUSINESS_TYPE"));

        mockMvc.perform(post("/api/v1/stores")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(storeAReq)))
                .andExpect(status().isCreated());

        assertThat(storeRepository.count()).isEqualTo(1);

        // Step 2: Select business type COFFEE
        mockMvc.perform(put("/api/v1/onboarding/business-type")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("businessTypeId", coffeeBtId))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.currentStep").value("CATEGORIES"))
                .andExpect(jsonPath("$.data.store.businessType.code").value("COFFEE"));

        // Step 3: Save suggested categories & complete onboarding
        mockMvc.perform(put("/api/v1/onboarding/categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "categories", List.of(
                                        Map.of("name", "Cà phê", "description", "Cà phê pha phin", "sortOrder", 1),
                                        Map.of("name", "Trà", "description", "Trà trái cây", "sortOrder", 2)
                                )
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.categoryCount").value(2));

        mockMvc.perform(post("/api/v1/onboarding/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.onboardingCompleted").value(true))
                .andExpect(jsonPath("$.data.currentStep").value("COMPLETED"));

        // Duplicate category name in same store must fail (409)
        mockMvc.perform(post("/api/v1/categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "  cà phê  "))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CATEGORY_ALREADY_EXISTS"));

        // Get category IDs for store A
        MvcResult catARes = mockMvc.perform(get("/api/v1/categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode catsA = objectMapper.readTree(catARes.getResponse().getContentAsString()).path("data");
        long coffeeCatIdA = catsA.get(0).path("id").asLong();
        long teaCatIdA = catsA.get(1).path("id").asLong();

        // Add products: Cà phê đen 25.000đ, Bạc xỉu 30.000đ, Cà phê sữa 30.000đ (duplicate price allowed!)
        MvcResult p1Res = mockMvc.perform(post("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Cà phê đen",
                                "sku", "CFD-01",
                                "categoryId", coffeeCatIdA,
                                "unitId", lyUnitId,
                                "sellingPrice", 25000,
                                "productType", "MADE_TO_ORDER"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.sku").value("CFD-01"))
                .andReturn();
        long p1Id = objectMapper.readTree(p1Res.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Duplicate SKU in same store must fail (409)
        mockMvc.perform(post("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Cà phê đen đặc biệt",
                                "sku", "cfd-01",
                                "categoryId", coffeeCatIdA,
                                "unitId", lyUnitId,
                                "sellingPrice", 28000,
                                "productType", "MADE_TO_ORDER"
                        ))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PRODUCT_SKU_ALREADY_EXISTS"));

        // Negative price must fail (400)
        mockMvc.perform(post("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Món lỗi giá",
                                "categoryId", coffeeCatIdA,
                                "unitId", lyUnitId,
                                "sellingPrice", -5000,
                                "productType", "DIRECT_SALE"
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        // Add Bạc xỉu 30.000đ (auto SKU) & Cà phê sữa 30.000đ (auto SKU)
        MvcResult p2Res = mockMvc.perform(post("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Bạc xỉu",
                                "categoryId", coffeeCatIdA,
                                "unitId", lyUnitId,
                                "sellingPrice", 30000,
                                "productType", "MADE_TO_ORDER"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.sku").isNotEmpty())
                .andReturn();
        long p2Id = objectMapper.readTree(p2Res.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Cà phê sữa",
                                "categoryId", coffeeCatIdA,
                                "unitId", lyUnitId,
                                "sellingPrice", 30000,
                                "productType", "MADE_TO_ORDER"
                        ))))
                .andExpect(status().isCreated());

        // Search by price = 30000 returns both Bạc xỉu and Cà phê sữa; excludeProductId excludes self
        mockMvc.perform(get("/api/v1/products/by-price?amount=30000")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2));

        mockMvc.perform(get("/api/v1/products/by-price?amount=30000&excludeProductId=" + p2Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].name").value("Cà phê sữa"));

        // Quick price update & status toggle & block deleting category with active products
        mockMvc.perform(patch("/api/v1/products/" + p1Id + "/price")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("sellingPrice", 26000))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sellingPrice").value(26000.0));

        mockMvc.perform(delete("/api/v1/categories/" + coffeeCatIdA)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CATEGORY_IN_USE"));

        // Deleting empty category (Trà) succeeds and allows recreating "Trà" later
        mockMvc.perform(delete("/api/v1/categories/" + teaCatIdA)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Trà"))))
                .andExpect(status().isCreated());

        // ===== KỊCH BẢN 2: Tài khoản B — Giò Chả Hoàng (Multi-Tenant Isolation) =====
        String tokenB = registerAndLogin("Trần Văn B", "owner.b@example.com", "0903000001");

        mockMvc.perform(put("/api/v1/onboarding/store")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Giò Chả Hoàng"))))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/v1/onboarding/business-type")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("businessTypeId", gioChaBtId))))
                .andExpect(status().isOk());

        // Store B CAN create a category with the same name as Store A ("Cà phê" or "Giò lụa")
        MvcResult catBRes = mockMvc.perform(post("/api/v1/categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Cà phê"))))
                .andExpect(status().isCreated())
                .andReturn();
        long catIdB = objectMapper.readTree(catBRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/onboarding/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isOk());

        // User B adds Giò lụa 180.000đ/kg
        mockMvc.perform(post("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Giò lụa",
                                "categoryId", catIdB,
                                "unitId", kgUnitId,
                                "sellingPrice", 180000,
                                "productType", "DIRECT_SALE"
                        ))))
                .andExpect(status().isCreated());

        // User B only sees 1 product (Giò lụa), NOT Store A's products
        mockMvc.perform(get("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalProducts").value(1))
                .andExpect(jsonPath("$.data.page.items[0].name").value("Giò lụa"));

        // User B CANNOT access or delete User A's product (403)
        mockMvc.perform(get("/api/v1/products/" + p1Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/v1/products/" + p1Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isForbidden());

        // User B CANNOT assign Store A's categoryId to User B's product (403)
        mockMvc.perform(post("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Chả quế hack",
                                "categoryId", coffeeCatIdA,
                                "unitId", kgUnitId,
                                "sellingPrice", 160000,
                                "productType", "DIRECT_SALE"
                        ))))
                .andExpect(status().isForbidden());

        // ===== KỊCH BẢN 3: User A logs in again -> onboardingCompleted = true, data intact =====
        MvcResult reLoginA = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "owner.a@example.com",
                                "password", "StrongPass123!"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String newTokenA = objectMapper.readTree(reLoginA.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        mockMvc.perform(get("/api/v1/onboarding/status")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + newTokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.onboardingCompleted").value(true))
                .andExpect(jsonPath("$.data.store.name").value("Cà phê Mộc"))
                .andExpect(jsonPath("$.data.productCount").value(3));

        // Soft delete product p1 and verify totalProducts becomes 2
        mockMvc.perform(delete("/api/v1/products/" + p1Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + newTokenA))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + newTokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalProducts").value(2));
    }
}
