package com.soquay.modules.inventory.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.modules.inventory.enums.StockLevelStatus;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Pure BigDecimal Moving Weighted Average Cost (Bình quân gia quyền liên hoàn) calculator.
 * Precision & Scale standard:
 * - Quantity: scale 6 (DECIMAL(19,6)), RoundingMode.HALF_UP
 * - Total Value: scale 6 (DECIMAL(24,6)), RoundingMode.HALF_UP
 * - Average Cost: scale 8 (DECIMAL(24,8)), RoundingMode.HALF_UP (avoids premature rounding)
 */
@Service
public class AverageCostService {

    public static final int QUANTITY_SCALE = 6;
    public static final int VALUE_SCALE = 6;
    public static final int COST_SCALE = 8;

    public WeightedAverageResult calculateStockIn(
            BigDecimal currentQuantity,
            BigDecimal currentTotalValue,
            BigDecimal incomingBaseQuantity,
            BigDecimal incomingTotalValue
    ) {
        if (incomingBaseQuantity == null || incomingBaseQuantity.compareTo(BigDecimal.ZERO) <= 0) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Số lượng nhập kho phải lớn hơn 0");
        }
        if (incomingTotalValue == null || incomingTotalValue.compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Giá trị nhập kho không được âm");
        }

        BigDecimal safeCurrentQty = (currentQuantity == null || currentQuantity.compareTo(BigDecimal.ZERO) < 0)
                ? BigDecimal.ZERO
                : currentQuantity;
        BigDecimal safeCurrentVal = (currentTotalValue == null || currentTotalValue.compareTo(BigDecimal.ZERO) < 0)
                ? BigDecimal.ZERO
                : currentTotalValue;

        BigDecimal newQuantity = safeCurrentQty.add(incomingBaseQuantity)
                .setScale(QUANTITY_SCALE, RoundingMode.HALF_UP);
        BigDecimal newTotalValue = safeCurrentVal.add(incomingTotalValue)
                .setScale(VALUE_SCALE, RoundingMode.HALF_UP);

        BigDecimal newAverageCost;
        if (newQuantity.compareTo(BigDecimal.ZERO) > 0) {
            newAverageCost = newTotalValue.divide(newQuantity, COST_SCALE, RoundingMode.HALF_UP);
        } else {
            newAverageCost = BigDecimal.ZERO.setScale(COST_SCALE, RoundingMode.HALF_UP);
        }

        return new WeightedAverageResult(newQuantity, newAverageCost, newTotalValue);
    }

    public StockLevelStatus evaluateStockLevel(BigDecimal quantity, BigDecimal minimumStock) {
        BigDecimal qty = quantity == null ? BigDecimal.ZERO : quantity;
        BigDecimal min = minimumStock == null ? BigDecimal.ZERO : minimumStock;

        if (qty.compareTo(BigDecimal.ZERO) <= 0) {
            return StockLevelStatus.OUT_OF_STOCK;
        }
        if (min.compareTo(BigDecimal.ZERO) > 0 && qty.compareTo(min) <= 0) {
            return StockLevelStatus.LOW_STOCK;
        }
        return StockLevelStatus.IN_STOCK;
    }

    public record WeightedAverageResult(
            BigDecimal newQuantity,
            BigDecimal newAverageCost,
            BigDecimal newTotalValue
    ) {
    }
}
