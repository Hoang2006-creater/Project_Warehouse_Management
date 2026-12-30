package com.soquay.modules.order;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.soquay.modules.inventory.entity.Inventory;
import com.soquay.modules.inventory.repository.InventoryRepository;
import com.soquay.modules.unit.repository.UnitRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class T05ToT08EndToEndIntegrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private UnitRepository unitRepository;
    @Autowired
    private InventoryRepository inventoryRepository;
    @Autowired
    private JdbcTemplate jdbcTemplate;

    @AfterEach
    void tearDown() {
        jdbcTemplate.execute("DELETE FROM bank_transactions");
        jdbcTemplate.execute("DELETE FROM store_payment_configs");
        jdbcTemplate.execute("DELETE FROM order_items");
        jdbcTemplate.execute("DELETE FROM orders");
        jdbcTemplate.execute("DELETE FROM stock_issue_items");
        jdbcTemplate.execute("DELETE FROM stock_issues");
        jdbcTemplate.execute("DELETE FROM product_recipes");
        jdbcTemplate.execute("DELETE FROM inventory_movements");
        jdbcTemplate.execute("DELETE FROM stock_receipt_items");
        jdbcTemplate.execute("DELETE FROM stock_receipts");
        jdbcTemplate.execute("DELETE FROM unit_conversions");
        jdbcTemplate.execute("DELETE FROM inventories");
        jdbcTemplate.execute("DELETE FROM ingredients");
        jdbcTemplate.execute("DELETE FROM products");
        jdbcTemplate.execute("DELETE FROM categories");
        jdbcTemplate.execute("DELETE FROM code_sequences");
        jdbcTemplate.execute("DELETE FROM stores");
        jdbcTemplate.execute("DELETE FROM refresh_tokens");
        jdbcTemplate.execute("DELETE FROM user_identities");
        jdbcTemplate.execute("DELETE FROM users");
    }

    private record AuthUser(Long storeId, String token) {
    }

    private AuthUser registerLoginAndOnboard(String fullName, String email, String phone, String storeName) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", fullName,
                                "email", email,
                                "phone", phone,
                                "password", "Password123!",
                                "confirmPassword", "Password123!"
                        ))))
                .andExpect(status().isCreated());

        MvcResult loginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "Password123!"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String token = objectMapper.readTree(loginRes.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        MvcResult storeRes = mockMvc.perform(put("/api/v1/onboarding/store")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", storeName))))
                .andExpect(status().isOk())
                .andReturn();
        long storeId = objectMapper.readTree(storeRes.getResponse().getContentAsString())
                .path("data").path("store").path("id").asLong();

        mockMvc.perform(put("/api/v1/onboarding/business-type")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("businessTypeId", 1))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/onboarding/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk());

        return new AuthUser(storeId, token);
    }

    private Long unitId(String code) {
        return unitRepository.findAll().stream()
                .filter(u -> u.getCode().equalsIgnoreCase(code))
                .findFirst()
                .orElseThrow()
                .getId();
    }

    @Test
    @DisplayName("T05 + T06 + T07 + T08 E2E: Công thức, Xuất kho, POS snapshot giá bán, QR chung, Tìm tổ hợp & Trừ kho")
    void fullT05ToT08Flow() throws Exception {
        AuthUser ownerA = registerLoginAndOnboard("Chủ Quán A", "t05a@example.com", "0908111111", "Cà Phê T05-T08");
        AuthUser ownerB = registerLoginAndOnboard("Chủ Quán B", "t05b@example.com", "0908222222", "Cửa Hàng Khác");

        Long gramId = unitId("GRAM");
        Long kgId = unitId("KILOGRAM");
        Long mlId = unitId("MILILIT");
        Long lyId = unitId("LY");
        Long chaiId = unitId("CHAI");

        // 1. Setup Ingredients: Coffee (GRAM) & Condensed Milk (MILILIT)
        long coffeeIngId = objectMapper.readTree(mockMvc.perform(post("/api/v1/ingredients")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Cà phê hạt", "unitId", gramId, "minimumStock", 100))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        long milkIngId = objectMapper.readTree(mockMvc.perform(post("/api/v1/ingredients")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Sữa đặc", "unitId", mlId, "minimumStock", 100))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        // 2. Setup Products: Cà phê sữa (MADE_TO_ORDER, 30k), Cà phê đen (MADE_TO_ORDER, 25k), Coca Cola (DIRECT_SALE, 15k)
        long cfSuaId = objectMapper.readTree(mockMvc.perform(post("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Cà phê sữa", "unitId", lyId, "sellingPrice", 30000, "productType", "MADE_TO_ORDER"
                        ))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        long cfDenId = objectMapper.readTree(mockMvc.perform(post("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Cà phê đen", "unitId", lyId, "sellingPrice", 25000, "productType", "MADE_TO_ORDER"
                        ))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        long cocaId = objectMapper.readTree(mockMvc.perform(post("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Coca Cola", "unitId", chaiId, "sellingPrice", 15000, "productType", "DIRECT_SALE", "minimumStock", 5
                        ))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        // 3. Stock-in initial inventory: 1 kg coffee @ 200k (1000g @ 200đ/g), 1000 ml milk @ 50đ/ml, 10 chai Coca @ 8k
        long recId = objectMapper.readTree(mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierName", "NCC Tổng",
                                "items", List.of(
                                        Map.of("ingredientId", coffeeIngId, "unitId", kgId, "quantity", 1, "unitPrice", 200000),
                                        Map.of("ingredientId", milkIngId, "unitId", mlId, "quantity", 1000, "unitPrice", 50),
                                        Map.of("productId", cocaId, "unitId", chaiId, "quantity", 10, "unitPrice", 8000)
                                )
                        ))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/stock-receipts/" + recId + "/confirm")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isOk());

        // ================= T05: RECIPES & MANUAL STOCK ISSUE =================
        // Cà phê sữa recipe: 20g coffee (4,000đ) + 30ml milk (1,500đ) -> COGS = 5,500đ, gross profit = 24,500đ
        mockMvc.perform(put("/api/v1/recipes/product/" + cfSuaId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", List.of(
                                        Map.of("ingredientId", coffeeIngId, "unitId", gramId, "quantity", 20),
                                        Map.of("ingredientId", milkIngId, "unitId", mlId, "quantity", 30)
                                )
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.ingredientCount").value(2))
                .andExpect(jsonPath("$.data.estimatedUnitCost").value(5500.0))
                .andExpect(jsonPath("$.data.estimatedGrossProfit").value(24500.0));

        // Cà phê đen recipe: 25g coffee (5,000đ)
        mockMvc.perform(put("/api/v1/recipes/product/" + cfDenId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", List.of(Map.of("ingredientId", coffeeIngId, "unitId", gramId, "quantity", 25))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.estimatedUnitCost").value(5000.0));

        // Manual stock issue: issue 100g damaged coffee -> remaining 900g, avgCost stays 200đ/g
        long issueId = objectMapper.readTree(mockMvc.perform(post("/api/v1/stock-issues")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "issueType", "DAMAGED",
                                "note", "Hao hụt khi xay",
                                "items", List.of(Map.of("ingredientId", coffeeIngId, "unitId", gramId, "quantity", 100))
                        ))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/stock-issues/" + issueId + "/confirm")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.data.totalCost").value(20000.0));

        Inventory coffeeAfterIssue = inventoryRepository.findByStoreIdAndIngredientId(ownerA.storeId(), coffeeIngId).orElseThrow();
        assertThat(coffeeAfterIssue.getQuantity()).isEqualByComparingTo("900");
        assertThat(coffeeAfterIssue.getAverageCost()).isEqualByComparingTo("200");

        // Insufficient stock issue (> 900g) must fail 409 INSUFFICIENT_STOCK and leave stock unchanged
        long badIssueId = objectMapper.readTree(mockMvc.perform(post("/api/v1/stock-issues")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "issueType", "MANUAL_OUT",
                                "items", List.of(Map.of("ingredientId", coffeeIngId, "unitId", gramId, "quantity", 5000))
                        ))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/stock-issues/" + badIssueId + "/confirm")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INSUFFICIENT_STOCK"));

        // ================= T08: POS ORDER + FROZEN PRICE SNAPSHOT + AUTO DEDUCT =================
        // Sell 2x Cà phê sữa (60k, cost 11k) + 3x Coca Cola (45k, cost 24k) -> total 105k, cost 35k, profit 70k
        MvcResult posRes = mockMvc.perform(post("/api/v1/orders")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Anh Nam",
                                "paymentMethod", "CASH",
                                "discountAmount", 0,
                                "items", List.of(
                                        Map.of("productId", cfSuaId, "quantity", 2),
                                        Map.of("productId", cocaId, "quantity", 3)
                                )
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.totalAmount").value(105000.0))
                .andExpect(jsonPath("$.data.totalCost").value(35000.0))
                .andExpect(jsonPath("$.data.grossProfit").value(70000.0))
                .andReturn();
        long posOrderId = objectMapper.readTree(posRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Check stock after POS: coffee 900 - 40 = 860g, milk 1000 - 60 = 940ml, coca 10 - 3 = 7 chai
        assertThat(inventoryRepository.findByStoreIdAndIngredientId(ownerA.storeId(), coffeeIngId).orElseThrow().getQuantity())
                .isEqualByComparingTo("860");
        assertThat(inventoryRepository.findByStoreIdAndIngredientId(ownerA.storeId(), milkIngId).orElseThrow().getQuantity())
                .isEqualByComparingTo("940");
        assertThat(inventoryRepository.findByStoreIdAndProductId(ownerA.storeId(), cocaId).orElseThrow().getQuantity())
                .isEqualByComparingTo("7");

        // Change Cà phê sữa selling price from 30k -> 45k, verify old order snapshot STILL has 30,000đ!
        mockMvc.perform(patch("/api/v1/products/" + cfSuaId + "/price")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("sellingPrice", 45000))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/orders/" + posOrderId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].sellingPriceSnapshot").value(30000.0))
                .andExpect(jsonPath("$.data.totalAmount").value(105000.0));

        // Reset Cà phê sữa back to 30k for T07 combination test
        mockMvc.perform(patch("/api/v1/products/" + cfSuaId + "/price")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("sellingPrice", 30000))))
                .andExpect(status().isOk());

        // ================= T06 & T07: COMMON QR + SIMULATED TX + COMBO MATCH + CONFIRM + DEDUCT =================
        mockMvc.perform(put("/api/v1/payments/qr-config")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "bankCode", "MB",
                                "bankName", "MB Bank",
                                "accountNumber", "0987654321",
                                "accountHolder", "NGUYEN VAN A",
                                "defaultDescription", "Thanh toan So Quay"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.qrImageUrl").value(org.hamcrest.Matchers.containsString("MB-0987654321")));

        // Simulate incoming 55,000đ transfer (matches 1x Cà phê đen 25k + 1x Cà phê sữa 30k)
        MvcResult txRes = mockMvc.perform(post("/api/v1/payments/transactions/simulate")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 55000,
                                "senderName", "Chị Lan",
                                "transferContent", "CK tien ca phe"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.matchStatus").value("PENDING"))
                .andReturn();
        long txId = objectMapper.readTree(txRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Find exact combinations for 55,000đ
        MvcResult sugRes = mockMvc.perform(get("/api/v1/payments/transactions/" + txId + "/suggestions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.candidateCount").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)))
                .andReturn();
        JsonNode candidates = objectMapper.readTree(sugRes.getResponse().getContentAsString()).path("data").path("candidates");
        assertThat(candidates.toString()).contains("Cà phê sữa").contains("Cà phê đen");

        // Confirm transaction with 1x Cà phê đen (25g coffee) + 1x Cà phê sữa (20g coffee + 30ml milk)
        mockMvc.perform(post("/api/v1/payments/transactions/" + txId + "/confirm")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", List.of(
                                        Map.of("productId", cfDenId, "quantity", 1),
                                        Map.of("productId", cfSuaId, "quantity", 1)
                                ),
                                "note", "Xác nhận đúng 2 ly"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.matchStatus").value("CONFIRMED"))
                .andExpect(jsonPath("$.data.matchedOrderId").isNumber());

        // Double-confirm MUST be blocked (409) so stock is NEVER deducted twice
        mockMvc.perform(post("/api/v1/payments/transactions/" + txId + "/confirm")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", List.of(Map.of("productId", cfDenId, "quantity", 1))
                        ))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BANK_TRANSACTION_INVALID_STATUS"));

        // Verify inventory deducted once: coffee 860 - 45 = 815g, milk 940 - 30 = 910ml
        assertThat(inventoryRepository.findByStoreIdAndIngredientId(ownerA.storeId(), coffeeIngId).orElseThrow().getQuantity())
                .isEqualByComparingTo("815");
        assertThat(inventoryRepository.findByStoreIdAndIngredientId(ownerA.storeId(), milkIngId).orElseThrow().getQuantity())
                .isEqualByComparingTo("910");

        // Verify Order Summary: 2 orders (POS 105k + QR 55k = 160k revenue)
        mockMvc.perform(get("/api/v1/orders/summary")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalOrderCount").value(2))
                .andExpect(jsonPath("$.data.totalRevenue").value(160000.0));

        // Multi-tenant isolation: Owner B gets 403 on Owner A's recipes, issues, orders & bank tx
        mockMvc.perform(get("/api/v1/recipes/product/" + cfSuaId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerB.token()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/stock-issues/" + issueId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerB.token()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/orders/" + posOrderId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerB.token()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/payments/transactions/" + txId + "/suggestions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerB.token()))
                .andExpect(status().isForbidden());
    }
}
