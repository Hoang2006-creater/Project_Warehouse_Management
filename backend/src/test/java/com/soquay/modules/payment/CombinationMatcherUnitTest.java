package com.soquay.modules.payment;

import com.soquay.modules.payment.dto.response.CombinationMatchResponse;
import com.soquay.modules.payment.service.CombinationMatcherService;
import com.soquay.modules.product.entity.Product;
import com.soquay.modules.product.enums.ProductStatus;
import com.soquay.modules.product.enums.ProductType;
import com.soquay.modules.unit.entity.Unit;
import com.soquay.modules.unit.enums.UnitType;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class CombinationMatcherUnitTest {

    private final CombinationMatcherService matcher = new CombinationMatcherService();

    private Product product(long id, String sku, String name, String price) {
        Unit ly = Unit.builder().id(1L).code("LY").name("Ly").unitType(UnitType.COUNT).build();
        return Product.builder()
                .id(id)
                .sku(sku)
                .name(name)
                .unit(ly)
                .sellingPrice(new BigDecimal(price))
                .productType(ProductType.MADE_TO_ORDER)
                .status(ProductStatus.ACTIVE)
                .build();
    }

    @Test
    @DisplayName("T07: Tìm chính xác 1 món, trùng giá, tổ hợp nhiều món và trường hợp không khớp")
    void matchesSingleDuplicateMultiAndNone() {
        List<Product> catalog = List.of(
                product(1L, "CFD", "Cà phê đen", "25000"),
                product(2L, "BX", "Bạc xỉu", "30000"),
                product(3L, "CFS", "Cà phê sữa", "30000"),
                product(4L, "TD", "Trà đào", "35000")
        );

        // Single exact: 25,000 -> only 1x Cà phê đen
        CombinationMatchResponse r25 = matcher.findCombinations(new BigDecimal("25000"), catalog);
        assertThat(r25.matchType()).isEqualTo("SINGLE_EXACT");
        assertThat(r25.candidates()).hasSize(1);
        assertThat(r25.candidates().get(0).summaryLabel()).isEqualTo("1× Cà phê đen");

        // Duplicate price: 30,000 -> Bạc xỉu OR Cà phê sữa
        CombinationMatchResponse r30 = matcher.findCombinations(new BigDecimal("30000"), catalog);
        assertThat(r30.matchType()).isEqualTo("MULTIPLE_CANDIDATES");
        assertThat(r30.candidates()).hasSize(2);

        // Multi-item combination: 55,000 -> (Cà phê đen + Bạc xỉu) OR (Cà phê đen + Cà phê sữa)
        CombinationMatchResponse r55 = matcher.findCombinations(new BigDecimal("55000"), catalog);
        assertThat(r55.matchType()).isEqualTo("MULTIPLE_CANDIDATES");
        assertThat(r55.candidates()).hasSize(2);
        assertThat(r55.candidates()).allSatisfy(c -> {
            assertThat(c.totalQuantity()).isEqualTo(2);
            assertThat(c.totalAmount()).isEqualByComparingTo("55000");
        });

        // Multi-item combination: 60,000 -> (2x Bạc xỉu), (2x Cà phê sữa), (1x Bạc xỉu + 1x Cà phê sữa), (Cà phê đen + Trà đào)
        CombinationMatchResponse r60 = matcher.findCombinations(new BigDecimal("60000"), catalog);
        assertThat(r60.matchType()).isEqualTo("MULTIPLE_CANDIDATES");
        assertThat(r60.candidates().size()).isGreaterThanOrEqualTo(4);

        // No match: 13,000
        CombinationMatchResponse r13 = matcher.findCombinations(new BigDecimal("13000"), catalog);
        assertThat(r13.matchType()).isEqualTo("NO_MATCH");
        assertThat(r13.candidates()).isEmpty();
    }
}
