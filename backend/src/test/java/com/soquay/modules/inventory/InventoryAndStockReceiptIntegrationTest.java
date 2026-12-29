package com.soquay.modules.inventory;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.soquay.modules.auth.repository.RefreshTokenRepository;
import com.soquay.modules.auth.repository.UserIdentityRepository;
import com.soquay.modules.businesstype.repository.BusinessTypeRepository;
import com.soquay.modules.category.repository.CategoryRepository;
import com.soquay.modules.ingredient.entity.Ingredient;
import com.soquay.modules.ingredient.repository.IngredientRepository;
import com.soquay.modules.inventory.entity.Inventory;
import com.soquay.modules.inventory.repository.InventoryRepository;
import com.soquay.modules.inventorymovement.repository.InventoryMovementRepository;
import com.soquay.modules.product.repository.ProductRepository;
import com.soquay.modules.stockreceipt.repository.StockReceiptItemRepository;
import com.soquay.modules.stockreceipt.repository.StockReceiptRepository;
import com.soquay.modules.stockreceipt.service.StockReceiptService;
import com.soquay.modules.store.repository.CodeSequenceRepository;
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

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class InventoryAndStockReceiptIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private InventoryMovementRepository movementRepository;
    @Autowired private StockReceiptItemRepository receiptItemRepository;
    @Autowired private StockReceiptRepository receiptRepository;
    @Autowired private InventoryRepository inventoryRepository;
    @Autowired private IngredientRepository ingredientRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private CodeSequenceRepository codeSequenceRepository;
    @Autowired private StoreRepository storeRepository;
    @Autowired private BusinessTypeRepository businessTypeRepository;
    @Autowired private UnitRepository unitRepository;
    @Autowired private RefreshTokenRepository refreshTokenRepository;
    @Autowired private UserIdentityRepository userIdentityRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private LoginRateLimiter loginRateLimiter;
    @Autowired private StockReceiptService stockReceiptService;

    @BeforeEach
    @AfterEach
    void cleanDatabase() {
        movementRepository.deleteAll();
        receiptItemRepository.deleteAll();
        receiptRepository.deleteAll();
        inventoryRepository.deleteAll();
        ingredientRepository.deleteAll();
        productRepository.deleteAll();
        categoryRepository.deleteAll();
        codeSequenceRepository.deleteAll();
        storeRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        userIdentityRepository.deleteAll();
        userRepository.deleteAll();
        loginRateLimiter.clearAll();
    }

    private AuthUser registerLoginAndOnboard(String fullName, String email, String phone, String storeName) throws Exception {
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

        MvcResult loginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "StrongPass123!"
                        ))))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode data = objectMapper.readTree(loginRes.getResponse().getContentAsString()).path("data");
        String token = data.path("accessToken").asText();
        Long userId = data.path("user").path("id").asLong();
        Long coffeeId = businessTypeRepository.findByCode("COFFEE").orElseThrow().getId();

        mockMvc.perform(put("/api/v1/onboarding/store")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", storeName))))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/v1/onboarding/business-type")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("businessTypeId", coffeeId))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/onboarding/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk());

        Long storeId = storeRepository.findAll().stream()
                .filter(s -> s.getOwner().getId().equals(userId)).findFirst().orElseThrow().getId();
        return new AuthUser(userId, storeId, token);
    }

    private Long unitId(String code) {
        return unitRepository.findAll().stream()
                .filter(u -> code.equals(u.getCode())).findFirst().orElseThrow().getId();
    }

    @Test
    @DisplayName("TEST 01-10: Nhập kho lần 1 & 2, nháp/hủy, chặn xác nhận 2 lần, quy đổi KG->GRAM, validate, chặn cửa hàng khác")
    void fullStockReceiptAndInventoryLifecycle() throws Exception {
        AuthUser ownerA = registerLoginAndOnboard("Chủ A", "inv.a@example.com", "0905000001", "Cà phê Mộc");
        AuthUser ownerB = registerLoginAndOnboard("Chủ B", "inv.b@example.com", "0905000002", "Trà Sữa B");

        Long goiUnit = unitId("GOI");
        Long gramUnit = unitId("GRAM");
        Long kgUnit = unitId("KILOGRAM");
        Long lyUnit = unitId("LY");

        // Create ingredient 1 (auto code NL000001): Đường gói (đơn vị Gói)
        MvcResult ing1Res = mockMvc.perform(post("/api/v1/ingredients")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Đường gói",
                                "unitId", goiUnit,
                                "minimumStock", 5
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.code").value("NL000001"))
                .andReturn();
        long ing1Id = objectMapper.readTree(ing1Res.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Create ingredient 2 (auto code NL000002): Cà phê hạt (đơn vị gốc Gram)
        MvcResult ing2Res = mockMvc.perform(post("/api/v1/ingredients")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Cà phê hạt",
                                "unitId", gramUnit,
                                "minimumStock", 1000
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.code").value("NL000002"))
                .andReturn();
        long ing2Id = objectMapper.readTree(ing2Res.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Create MADE_TO_ORDER product -> MUST NOT be stocked in directly
        MvcResult mtoRes = mockMvc.perform(post("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Cà phê sữa",
                                "unitId", lyUnit,
                                "sellingPrice", 30000,
                                "productType", "MADE_TO_ORDER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long mtoId = objectMapper.readTree(mtoRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", List.of(Map.of("productId", mtoId, "unitId", lyUnit, "quantity", 10, "unitPrice", 15000))
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PRODUCT_NOT_DIRECT_SALE"));

        // TEST 08 & 09: Negative/zero quantity and negative price rejected
        mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", List.of(Map.of("ingredientId", ing1Id, "unitId", goiUnit, "quantity", 0, "unitPrice", 20000))
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", List.of(Map.of("ingredientId", ing1Id, "unitId", goiUnit, "quantity", 5, "unitPrice", -1000))
                        ))))
                .andExpect(status().isBadRequest());

        // TEST 04 & 05: DRAFT receipt does NOT change stock; CANCELLED receipt does NOT change stock
        MvcResult draftRes = mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierName", "NCC Nháp",
                                "items", List.of(Map.of("ingredientId", ing1Id, "unitId", goiUnit, "quantity", 10, "unitPrice", 20000))
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("DRAFT"))
                .andExpect(jsonPath("$.data.totalAmount").value(200000.0))
                .andReturn();
        long draftId = objectMapper.readTree(draftRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        assertThat(inventoryRepository.findByStoreIdAndIngredientId(ownerA.storeId(), ing1Id)).isEmpty();

        mockMvc.perform(post("/api/v1/stock-receipts/" + draftId + "/cancel")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"));

        // Cancelled receipt cannot be confirmed
        mockMvc.perform(post("/api/v1/stock-receipts/" + draftId + "/confirm")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isConflict());

        // TEST 01: First confirmed receipt (10 gói x 20.000đ -> qty=10, avgCost=20.000, totalValue=200.000)
        MvcResult r1Res = mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierName", "NCC 1",
                                "items", List.of(Map.of("ingredientId", ing1Id, "unitId", goiUnit, "quantity", 10, "unitPrice", 20000))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long r1Id = objectMapper.readTree(r1Res.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/stock-receipts/" + r1Id + "/confirm")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CONFIRMED"));

        // TEST 06: Confirming same receipt a second time MUST fail with 409 and NOT double-add stock
        mockMvc.perform(post("/api/v1/stock-receipts/" + r1Id + "/confirm")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("STOCK_RECEIPT_INVALID_STATUS"));

        Inventory inv1AfterR1 = inventoryRepository.findByStoreIdAndIngredientId(ownerA.storeId(), ing1Id).orElseThrow();
        assertThat(inv1AfterR1.getQuantity()).isEqualByComparingTo("10");
        assertThat(inv1AfterR1.getAverageCost()).isEqualByComparingTo("20000");
        assertThat(inv1AfterR1.getTotalValue()).isEqualByComparingTo("200000");

        // Ingredient with stock > 0 CANNOT be deleted, and unit CANNOT be changed after receipt history
        mockMvc.perform(delete("/api/v1/ingredients/" + ing1Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INGREDIENT_HAS_STOCK"));

        mockMvc.perform(put("/api/v1/ingredients/" + ing1Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Đường gói",
                                "unitId", gramUnit,
                                "minimumStock", 5
                        ))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INGREDIENT_UNIT_LOCKED"));

        // TEST 02: Second confirmed receipt (10 gói x 30.000đ -> qty=20, avgCost=25.000, totalValue=500.000)
        MvcResult r2Res = mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierName", "NCC 2",
                                "items", List.of(Map.of("ingredientId", ing1Id, "unitId", goiUnit, "quantity", 10, "unitPrice", 30000))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long r2Id = objectMapper.readTree(r2Res.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/stock-receipts/" + r2Id + "/confirm")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isOk());

        Inventory inv1AfterR2 = inventoryRepository.findByStoreIdAndIngredientId(ownerA.storeId(), ing1Id).orElseThrow();
        assertThat(inv1AfterR2.getQuantity()).isEqualByComparingTo("20");
        assertThat(inv1AfterR2.getAverageCost()).isEqualByComparingTo("25000");
        assertThat(inv1AfterR2.getTotalValue()).isEqualByComparingTo("500000");

        // TEST 07: Unit conversion — 2 kg coffee @ 120.000đ/kg into base unit GRAM -> 2000g, avgCost=120đ/g, total=240.000đ
        MvcResult r3Res = mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierName", "NCC Cà phê",
                                "items", List.of(Map.of("ingredientId", ing2Id, "unitId", kgUnit, "quantity", 2, "unitPrice", 120000))
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.items[0].baseQuantity").value(2000.0))
                .andExpect(jsonPath("$.data.items[0].baseUnitPrice").value(120.0))
                .andReturn();
        long r3Id = objectMapper.readTree(r3Res.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/stock-receipts/" + r3Id + "/confirm")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isOk());

        Inventory inv2 = inventoryRepository.findByStoreIdAndIngredientId(ownerA.storeId(), ing2Id).orElseThrow();
        assertThat(inv2.getQuantity()).isEqualByComparingTo("2000");
        assertThat(inv2.getAverageCost()).isEqualByComparingTo("120");
        assertThat(inv2.getTotalValue()).isEqualByComparingTo("240000");

        // Summary KPI check: totalInventoryValue = 500,000 + 240,000 = 740,000
        mockMvc.perform(get("/api/v1/inventory/summary")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalItems").value(2))
                .andExpect(jsonPath("$.data.totalInventoryValue").value(740000.0));

        // Movement history has 3 STOCK_IN records
        mockMvc.perform(get("/api/v1/inventory-movements")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerA.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(3));

        // TEST 10: Owner B CANNOT access Owner A's ingredients, receipts, inventory, or movements
        mockMvc.perform(get("/api/v1/ingredients/" + ing1Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerB.token()))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/stock-receipts/" + r1Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerB.token()))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/inventory/" + inv1AfterR2.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerB.token()))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + ownerB.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", List.of(Map.of("ingredientId", ing1Id, "unitId", goiUnit, "quantity", 1, "unitPrice", 1000))
                        ))))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("TEST 11 & 12: Hai phiếu nhập đồng thời không mất dữ liệu & rollback toàn bộ khi 1 dòng lỗi")
    void concurrencyAndAtomicRollback() throws Exception {
        AuthUser owner = registerLoginAndOnboard("Chủ Đồng Thời", "concurrent@example.com", "0906000001", "Kho Đồng Thời");
        Long kgUnit = unitId("KILOGRAM");

        // Create 2 ingredients
        MvcResult ingARes = mockMvc.perform(post("/api/v1/ingredients")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Hạt Robusta", "unitId", kgUnit, "minimumStock", 2))))
                .andExpect(status().isCreated()).andReturn();
        long ingAId = objectMapper.readTree(ingARes.getResponse().getContentAsString()).path("data").path("id").asLong();

        MvcResult ingBRes = mockMvc.perform(post("/api/v1/ingredients")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Hạt Arabica", "unitId", kgUnit, "minimumStock", 2))))
                .andExpect(status().isCreated()).andReturn();
        long ingBId = objectMapper.readTree(ingBRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // TEST 11: Two receipts for the SAME ingredient confirmed concurrently (10kg x 100.000đ + 5kg x 130.000đ)
        MvcResult rec1Res = mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", List.of(Map.of("ingredientId", ingAId, "unitId", kgUnit, "quantity", 10, "unitPrice", 100000))
                        ))))
                .andExpect(status().isCreated()).andReturn();
        long rec1Id = objectMapper.readTree(rec1Res.getResponse().getContentAsString()).path("data").path("id").asLong();

        MvcResult rec2Res = mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", List.of(Map.of("ingredientId", ingAId, "unitId", kgUnit, "quantity", 5, "unitPrice", 130000))
                        ))))
                .andExpect(status().isCreated()).andReturn();
        long rec2Id = objectMapper.readTree(rec2Res.getResponse().getContentAsString()).path("data").path("id").asLong();

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch go = new CountDownLatch(1);
        try {
            Callable<Void> task1 = () -> {
                ready.countDown();
                go.await();
                stockReceiptService.confirmReceipt(owner.userId(), rec1Id);
                return null;
            };
            Callable<Void> task2 = () -> {
                ready.countDown();
                go.await();
                stockReceiptService.confirmReceipt(owner.userId(), rec2Id);
                return null;
            };
            Future<Void> f1 = pool.submit(task1);
            Future<Void> f2 = pool.submit(task2);
            ready.await();
            go.countDown();
            f1.get();
            f2.get();
        } finally {
            pool.shutdownNow();
        }

        Inventory invA = inventoryRepository.findByStoreIdAndIngredientId(owner.storeId(), ingAId).orElseThrow();
        assertThat(invA.getQuantity()).isEqualByComparingTo("15");
        assertThat(invA.getTotalValue()).isEqualByComparingTo("1650000");
        assertThat(invA.getAverageCost()).isEqualByComparingTo("110000");

        // TEST 12: Multi-line receipt where line 2 becomes deleted before confirm -> ENTIRE transaction rolls back!
        MvcResult rollbackRecRes = mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", List.of(
                                        Map.of("ingredientId", ingAId, "unitId", kgUnit, "quantity", 10, "unitPrice", 200000),
                                        Map.of("ingredientId", ingBId, "unitId", kgUnit, "quantity", 5, "unitPrice", 150000)
                                )
                        ))))
                .andExpect(status().isCreated()).andReturn();
        long rollbackRecId = objectMapper.readTree(rollbackRecRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Soft-delete ingB before confirm so line 2 fails during confirmation
        Ingredient ingB = ingredientRepository.findById(ingBId).orElseThrow();
        ingB.softDelete(Instant.now());
        ingredientRepository.saveAndFlush(ingB);

        mockMvc.perform(post("/api/v1/stock-receipts/" + rollbackRecId + "/confirm")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token()))
                .andExpect(status().isNotFound());

        // Verify ingA inventory was NOT modified (still 15 kg, 110.000đ/kg) and receipt remains DRAFT
        Inventory invAAfterRollback = inventoryRepository.findByStoreIdAndIngredientId(owner.storeId(), ingAId).orElseThrow();
        assertThat(invAAfterRollback.getQuantity()).isEqualByComparingTo(new BigDecimal("15"));
        assertThat(invAAfterRollback.getAverageCost()).isEqualByComparingTo(new BigDecimal("110000"));
        assertThat(receiptRepository.findById(rollbackRecId).orElseThrow().getStatus().name()).isEqualTo("DRAFT");
    }

    @Test
    @DisplayName("TC03, TC04, TC05, TC06, TC07, TC16, TC17 & Idempotency: Quy đổi tùy chỉnh, chiết khấu phân bổ, không đổi giá bán")
    void customUnitConversionDiscountAllocationSellingPriceAndIdempotency() throws Exception {
        AuthUser owner = registerLoginAndOnboard("Chủ Chiết Khấu", "discount@example.com", "0907000001", "Cà Phê Discount");
        Long goiUnit = unitId("GOI");
        Long gramUnit = unitId("GRAM");
        Long kgUnit = unitId("KILOGRAM");
        Long mlUnit = unitId("MILILIT");
        Long hopUnit = unitId("HOP");
        Long chaiUnit = unitId("CHAI");

        // Create ingredients: Gói (TC01-TC03), Cà phê hạt (TC04), Sữa tươi (TC05)
        long goiIngId = objectMapper.readTree(mockMvc.perform(post("/api/v1/ingredients")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Trà gói", "unitId", goiUnit, "minimumStock", 5))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        long coffeeIngId = objectMapper.readTree(mockMvc.perform(post("/api/v1/ingredients")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Hạt cà phê rang mộc", "unitId", gramUnit, "minimumStock", 500))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        long milkIngId = objectMapper.readTree(mockMvc.perform(post("/api/v1/ingredients")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Sữa tươi 1L", "unitId", mlUnit, "minimumStock", 2000))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        // Create DIRECT_SALE product (TC17: sellingPrice = 15,000đ must NOT change when averageCost changes)
        long sodaProdId = objectMapper.readTree(mockMvc.perform(post("/api/v1/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Coca Cola chai",
                                "unitId", chaiUnit,
                                "sellingPrice", 15000,
                                "productType", "DIRECT_SALE",
                                "minimumStock", 10
                        ))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        // TC05: Before configuring custom conversion (1 Hộp = 1000 ml), HOP -> ML is rejected
        mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "items", List.of(Map.of("ingredientId", milkIngId, "unitId", hopUnit, "quantity", 5, "unitPrice", 30000))
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("UNIT_CONVERSION_NOT_SUPPORTED"));

        // Configure per-item custom conversion: 1 Hộp = 1000 ml for Sữa tươi 1L
        mockMvc.perform(post("/api/v1/inventory/unit-conversions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", milkIngId,
                                "fromUnitId", hopUnit,
                                "conversionFactor", 1000
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.conversionFactor").value(1000.0));

        // TC01 + TC02 + TC03: 10x20k -> 10@20k; +10x30k -> 20@25k; +5x40k -> 25@28k (totalValue=700,000)
        for (int[] lot : new int[][]{{10, 20000}, {10, 30000}, {5, 40000}}) {
            long recId = objectMapper.readTree(mockMvc.perform(post("/api/v1/stock-receipts")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "items", List.of(Map.of("ingredientId", goiIngId, "unitId", goiUnit, "quantity", lot[0], "unitPrice", lot[1]))
                            ))))
                    .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();
            mockMvc.perform(post("/api/v1/stock-receipts/" + recId + "/complete")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token()))
                    .andExpect(status().isOk());
        }
        Inventory goiInv = inventoryRepository.findByStoreIdAndIngredientId(owner.storeId(), goiIngId).orElseThrow();
        assertThat(goiInv.getQuantity()).isEqualByComparingTo("25");
        assertThat(goiInv.getAverageCost()).isEqualByComparingTo("28000");
        assertThat(goiInv.getTotalValue()).isEqualByComparingTo("700000");

        // TC04 + TC05 + TC06 (Multi-item receipt): 2kg coffee @ 200k + 5 hộp milk @ 30k
        long multiId = objectMapper.readTree(mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierName", "NCC Tổng Hợp",
                                "supplierInvoiceNumber", "HD-001",
                                "paymentMethod", "BANK_TRANSFER",
                                "idempotencyKey", "idem-key-001",
                                "items", List.of(
                                        Map.of("ingredientId", coffeeIngId, "unitId", kgUnit, "quantity", 2, "unitPrice", 200000),
                                        Map.of("ingredientId", milkIngId, "unitId", hopUnit, "quantity", 5, "unitPrice", 30000)
                                )
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.supplierInvoiceNumber").value("HD-001"))
                .andExpect(jsonPath("$.data.paymentMethod").value("BANK_TRANSFER"))
                .andExpect(jsonPath("$.data.totalAmount").value(550000.0))
                .andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        // Idempotency check: re-submitting with same idempotencyKey returns SAME receipt ID
        long duplicateId = objectMapper.readTree(mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierName", "NCC Tổng Hợp",
                                "idempotencyKey", "idem-key-001",
                                "items", List.of(
                                        Map.of("ingredientId", coffeeIngId, "unitId", kgUnit, "quantity", 2, "unitPrice", 200000)
                                )
                        ))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();
        assertThat(duplicateId).isEqualTo(multiId);

        mockMvc.perform(post("/api/v1/stock-receipts/" + multiId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].newAverageCost").isNumber());

        Inventory coffeeInv = inventoryRepository.findByStoreIdAndIngredientId(owner.storeId(), coffeeIngId).orElseThrow();
        assertThat(coffeeInv.getQuantity()).isEqualByComparingTo("2000");
        assertThat(coffeeInv.getAverageCost()).isEqualByComparingTo("200");
        assertThat(coffeeInv.getTotalValue()).isEqualByComparingTo("400000");

        Inventory milkInv = inventoryRepository.findByStoreIdAndIngredientId(owner.storeId(), milkIngId).orElseThrow();
        assertThat(milkInv.getQuantity()).isEqualByComparingTo("5000");
        assertThat(milkInv.getAverageCost()).isEqualByComparingTo("30");
        assertThat(milkInv.getTotalValue()).isEqualByComparingTo("150000");

        // TC16: Discount greater than subtotal must be rejected (400)
        mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "discountAmount", 250000,
                                "items", List.of(Map.of("productId", sodaProdId, "unitId", chaiUnit, "quantity", 20, "unitPrice", 10000))
                        ))))
                .andExpect(status().isBadRequest());

        // TC07 & TC17: Discount proportional allocation -> 20 chai x 10,000 = 200,000, discount = 20,000 -> net = 180,000 -> avgCost = 9,000
        long discRecId = objectMapper.readTree(mockMvc.perform(post("/api/v1/stock-receipts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "discountAmount", 20000,
                                "items", List.of(Map.of("productId", sodaProdId, "unitId", chaiUnit, "quantity", 20, "unitPrice", 10000))
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.subtotal").value(200000.0))
                .andExpect(jsonPath("$.data.discountAmount").value(20000.0))
                .andExpect(jsonPath("$.data.totalAmount").value(180000.0))
                .andExpect(jsonPath("$.data.items[0].allocatedDiscount").value(20000.0))
                .andExpect(jsonPath("$.data.items[0].netTotalPrice").value(180000.0))
                .andReturn().getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/stock-receipts/" + discRecId + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token()))
                .andExpect(status().isOk());

        Inventory sodaInv = inventoryRepository.findByStoreIdAndProductId(owner.storeId(), sodaProdId).orElseThrow();
        assertThat(sodaInv.getQuantity()).isEqualByComparingTo("20");
        assertThat(sodaInv.getAverageCost()).isEqualByComparingTo("9000");
        assertThat(sodaInv.getTotalValue()).isEqualByComparingTo("180000");

        // TC17: Product sellingPrice MUST remain 15,000đ unchanged!
        mockMvc.perform(get("/api/v1/products/" + sodaProdId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sellingPrice").value(15000.0));

        // Alias /api/v1/inventory/movements works
        mockMvc.perform(get("/api/v1/inventory/movements")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(6));
    }

    private record AuthUser(Long userId, Long storeId, String token) {
    }
}
