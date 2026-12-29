package com.soquay.modules.inventory.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.modules.inventory.enums.StockLevelStatus;
import com.soquay.modules.unit.entity.Unit;
import com.soquay.modules.unit.enums.UnitStatus;
import com.soquay.modules.unit.enums.UnitType;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AverageCostAndConversionUnitTest {

    private final AverageCostService averageCostService = new AverageCostService();
    private final UnitConversionService conversionService = new UnitConversionService();

    private Unit unit(String code, String name, UnitType type) {
        return Unit.builder().code(code).name(name).unitType(type).status(UnitStatus.ACTIVE).build();
    }

    @Test
    @DisplayName("TEST 01 & 02: Nhập 10 gói x 20.000đ rồi nhập thêm 10 gói x 30.000đ -> Tồn 20, Giá vốn 25.000đ, Giá trị 500.000đ")
    void averageCost_firstAndSecondReceipt_exact() {
        var step1 = averageCostService.calculateStockIn(
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                new BigDecimal("10"),
                new BigDecimal("200000")
        );
        assertThat(step1.newQuantity()).isEqualByComparingTo("10");
        assertThat(step1.newAverageCost()).isEqualByComparingTo("20000");
        assertThat(step1.newTotalValue()).isEqualByComparingTo("200000");

        var step2 = averageCostService.calculateStockIn(
                step1.newQuantity(),
                step1.newTotalValue(),
                new BigDecimal("10"),
                new BigDecimal("300000")
        );
        assertThat(step2.newQuantity()).isEqualByComparingTo("20");
        assertThat(step2.newAverageCost()).isEqualByComparingTo("25000");
        assertThat(step2.newTotalValue()).isEqualByComparingTo("500000");
    }

    @Test
    @DisplayName("TEST 03: Nhập khác số lượng 10kg x 100.000đ và 5kg x 130.000đ -> Tồn 15kg, Giá vốn 110.000đ/kg, Giá trị 1.650.000đ")
    void averageCost_differentQuantities_exact() {
        var step1 = averageCostService.calculateStockIn(
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                new BigDecimal("10"),
                new BigDecimal("1000000")
        );
        var step2 = averageCostService.calculateStockIn(
                step1.newQuantity(),
                step1.newTotalValue(),
                new BigDecimal("5"),
                new BigDecimal("650000")
        );
        assertThat(step2.newQuantity()).isEqualByComparingTo("15");
        assertThat(step2.newTotalValue()).isEqualByComparingTo("1650000");
        assertThat(step2.newAverageCost()).isEqualByComparingTo("110000");
    }

    @Test
    @DisplayName("TEST 07: Quy đổi đơn vị KG -> GRAM và LIT -> MILILIT chính xác, chặn quy đổi không tương thích")
    void unitConversion_compatibleAndIncompatible() {
        Unit kg = unit("KILOGRAM", "Kilogram", UnitType.WEIGHT);
        Unit gram = unit("GRAM", "Gram", UnitType.WEIGHT);
        Unit lit = unit("LIT", "Lít", UnitType.VOLUME);
        Unit ml = unit("MILILIT", "Mililít", UnitType.VOLUME);
        Unit hop = unit("HOP", "Hộp", UnitType.COUNT);

        var coffeeConv = conversionService.convertToBaseUnit(kg, gram, new BigDecimal("2"), new BigDecimal("120000"));
        assertThat(coffeeConv.conversionFactor()).isEqualByComparingTo("1000");
        assertThat(coffeeConv.baseQuantity()).isEqualByComparingTo("2000");
        assertThat(coffeeConv.baseUnitPrice()).isEqualByComparingTo("120");
        assertThat(coffeeConv.totalPrice()).isEqualByComparingTo("240000");

        var milkConv = conversionService.convertToBaseUnit(lit, ml, new BigDecimal("2"), new BigDecimal("30000"));
        assertThat(milkConv.baseQuantity()).isEqualByComparingTo("2000");
        assertThat(milkConv.baseUnitPrice()).isEqualByComparingTo("30");
        assertThat(milkConv.totalPrice()).isEqualByComparingTo("60000");

        assertThatThrownBy(() -> conversionService.convertToBaseUnit(hop, ml, BigDecimal.ONE, new BigDecimal("30000")))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> assertThat(((AppException) ex).getErrorCode())
                        .isEqualTo(ErrorCode.UNIT_CONVERSION_NOT_SUPPORTED));
    }

    @Test
    @DisplayName("Đánh giá ngưỡng tồn kho: =0 Hết hàng, <= ngưỡng Sắp hết, > ngưỡng Còn hàng")
    void stockLevelEvaluation_thresholds() {
        assertThat(averageCostService.evaluateStockLevel(BigDecimal.ZERO, new BigDecimal("10")))
                .isEqualTo(StockLevelStatus.OUT_OF_STOCK);
        assertThat(averageCostService.evaluateStockLevel(new BigDecimal("10"), new BigDecimal("10")))
                .isEqualTo(StockLevelStatus.LOW_STOCK);
        assertThat(averageCostService.evaluateStockLevel(new BigDecimal("11"), new BigDecimal("10")))
                .isEqualTo(StockLevelStatus.IN_STOCK);
    }
}
