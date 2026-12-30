package com.soquay.modules.inventory.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.modules.ingredient.entity.Ingredient;
import com.soquay.modules.ingredient.repository.IngredientRepository;
import com.soquay.modules.inventory.entity.Inventory;
import com.soquay.modules.inventory.repository.InventoryRepository;
import com.soquay.modules.inventorymovement.entity.InventoryMovement;
import com.soquay.modules.inventorymovement.enums.MovementType;
import com.soquay.modules.inventorymovement.repository.InventoryMovementRepository;
import com.soquay.modules.product.entity.Product;
import com.soquay.modules.product.enums.ProductType;
import com.soquay.modules.product.repository.ProductRepository;
import com.soquay.modules.recipe.entity.ProductRecipe;
import com.soquay.modules.recipe.repository.ProductRecipeRepository;
import com.soquay.modules.store.entity.Store;
import com.soquay.modules.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Shared atomic stock deduction engine (T05) used by:
 * 1) Manual Stock Issues (STOCK_OUT)
 * 2) POS Orders (SALE)
 * 3) Common QR Reconciliation Confirmation (SALE)
 *
 * Applies PESSIMISTIC_WRITE locks in deterministic sorted order to prevent deadlocks and negative stock.
 * Moving weighted average cost remains unchanged on stock-out; totalValue decreases proportionally.
 */
@Service
@RequiredArgsConstructor
public class StockDeductionService {

    private final InventoryRepository inventoryRepository;
    private final InventoryMovementRepository movementRepository;
    private final ProductRepository productRepository;
    private final IngredientRepository ingredientRepository;
    private final ProductRecipeRepository recipeRepository;

    @Transactional(propagation = Propagation.MANDATORY, rollbackFor = Exception.class)
    public DeductionOutcome deductIngredientBaseQty(
            Store store,
            User actor,
            Long ingredientId,
            BigDecimal baseQuantityToDeduct,
            MovementType movementType,
            String referenceType,
            Long referenceId,
            String referenceCode,
            String note,
            Instant now
    ) {
        Ingredient lockedIng = ingredientRepository.findByIdForUpdate(ingredientId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND, ErrorCode.INGREDIENT_NOT_FOUND, "Nguyên liệu không còn tồn tại"));
        if (!lockedIng.getStore().getId().equals(store.getId())) {
            throw new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền xuất nguyên liệu của cửa hàng khác");
        }

        Inventory inv = inventoryRepository.findByStoreIdAndIngredientIdForUpdate(store.getId(), lockedIng.getId())
                .orElseThrow(() -> insufficientStockError(
                        lockedIng.getName(), BigDecimal.ZERO, baseQuantityToDeduct, lockedIng.getUnit().getName()));

        return applyDeduction(
                store, actor, inv, lockedIng.getName(), lockedIng.getUnit().getName(),
                baseQuantityToDeduct, movementType, referenceType, referenceId, referenceCode, note, now);
    }

    @Transactional(propagation = Propagation.MANDATORY, rollbackFor = Exception.class)
    public DeductionOutcome deductDirectSaleProductBaseQty(
            Store store,
            User actor,
            Long productId,
            BigDecimal baseQuantityToDeduct,
            MovementType movementType,
            String referenceType,
            Long referenceId,
            String referenceCode,
            String note,
            Instant now
    ) {
        Product lockedProd = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND, ErrorCode.PRODUCT_NOT_FOUND, "Sản phẩm không còn tồn tại"));
        if (!lockedProd.getStore().getId().equals(store.getId())) {
            throw new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền xuất sản phẩm của cửa hàng khác");
        }
        if (lockedProd.getProductType() != ProductType.DIRECT_SALE) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.PRODUCT_NOT_DIRECT_SALE,
                    "Sản phẩm '" + lockedProd.getName() + "' là sản phẩm pha chế, không xuất kho trực tiếp theo thành phẩm");
        }

        Inventory inv = inventoryRepository.findByStoreIdAndProductIdForUpdate(store.getId(), lockedProd.getId())
                .orElseThrow(() -> insufficientStockError(
                        lockedProd.getName(), BigDecimal.ZERO, baseQuantityToDeduct, lockedProd.getUnit().getName()));

        return applyDeduction(
                store, actor, inv, lockedProd.getName(), lockedProd.getUnit().getName(),
                baseQuantityToDeduct, movementType, referenceType, referenceId, referenceCode, note, now);
    }

    /**
     * Deducts stock for a batch of sold products (POS or Common QR) and returns COGS per sold line:
     * - DIRECT_SALE: deducts product inventory directly.
     * - MADE_TO_ORDER: expands product_recipes and deducts each required ingredient inventory.
     * Locks targets in deterministic order to avoid deadlocks across concurrent checkouts.
     */
    @Transactional(propagation = Propagation.MANDATORY, rollbackFor = Exception.class)
    public Map<Long, BigDecimal> deductForOrderProducts(
            Store store,
            User actor,
            List<SoldProductLine> soldLines,
            Long orderId,
            String orderCode,
            String notePrefix,
            Instant now
    ) {
        // Pre-load recipes for all MADE_TO_ORDER products in order
        Map<Long, List<ProductRecipe>> recipesByProduct = new LinkedHashMap<>();
        List<PendingTarget> targets = new ArrayList<>();

        for (SoldProductLine line : soldLines) {
            Product prod = line.product();
            if (prod.getProductType() == ProductType.DIRECT_SALE) {
                targets.add(new PendingTarget(0, prod.getId(), line.lineIndex(), prod.getName(), line.quantity()));
            } else {
                List<ProductRecipe> recipes = recipesByProduct.computeIfAbsent(
                        prod.getId(),
                        pid -> recipeRepository.findByStoreIdAndProductIdWithDetails(store.getId(), pid)
                );
                for (ProductRecipe r : recipes) {
                    BigDecimal neededBaseQty = r.getBaseQuantity()
                            .multiply(line.quantity())
                            .setScale(AverageCostService.QUANTITY_SCALE, RoundingMode.HALF_UP);
                    targets.add(new PendingTarget(
                            1,
                            r.getIngredient().getId(),
                            line.lineIndex(),
                            prod.getName() + " → " + r.getIngredient().getName(),
                            neededBaseQty
                    ));
                }
            }
        }

        // Sort deterministically by (targetType, targetId) before locking
        targets.sort(Comparator.comparingInt(PendingTarget::type).thenComparingLong(PendingTarget::targetId));

        Map<Long, BigDecimal> costByLineIndex = new LinkedHashMap<>();
        for (SoldProductLine line : soldLines) {
            costByLineIndex.put(line.lineIndex(), BigDecimal.ZERO);
        }

        for (PendingTarget target : targets) {
            String movementNote = notePrefix + " " + orderCode + " (" + target.label() + ")";
            DeductionOutcome outcome;
            if (target.type() == 0) {
                outcome = deductDirectSaleProductBaseQty(
                        store, actor, target.targetId(), target.baseQty(),
                        MovementType.SALE, "ORDER", orderId, orderCode, movementNote, now);
            } else {
                outcome = deductIngredientBaseQty(
                        store, actor, target.targetId(), target.baseQty(),
                        MovementType.SALE, "ORDER", orderId, orderCode, movementNote, now);
            }
            costByLineIndex.merge(target.lineIndex(), outcome.totalCostExact(), BigDecimal::add);
        }

        return costByLineIndex;
    }

    private DeductionOutcome applyDeduction(
            Store store,
            User actor,
            Inventory inv,
            String itemName,
            String unitName,
            BigDecimal baseQuantityToDeduct,
            MovementType movementType,
            String referenceType,
            Long referenceId,
            String referenceCode,
            String note,
            Instant now
    ) {
        if (baseQuantityToDeduct == null || baseQuantityToDeduct.compareTo(BigDecimal.ZERO) <= 0) {
            throw new AppException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, "Số lượng xuất kho phải lớn hơn 0");
        }

        BigDecimal qtyBefore = inv.getQuantity();
        if (qtyBefore.compareTo(baseQuantityToDeduct) < 0) {
            throw insufficientStockError(itemName, qtyBefore, baseQuantityToDeduct, unitName);
        }

        BigDecimal avgCost = inv.getAverageCost();
        BigDecimal newQty = qtyBefore.subtract(baseQuantityToDeduct)
                .setScale(AverageCostService.QUANTITY_SCALE, RoundingMode.HALF_UP);

        BigDecimal deductedValueExact;
        BigDecimal newTotalValue;
        if (newQty.compareTo(BigDecimal.ZERO) == 0) {
            deductedValueExact = inv.getTotalValue();
            newTotalValue = BigDecimal.ZERO.setScale(AverageCostService.VALUE_SCALE, RoundingMode.HALF_UP);
        } else {
            deductedValueExact = baseQuantityToDeduct.multiply(avgCost)
                    .setScale(AverageCostService.VALUE_SCALE, RoundingMode.HALF_UP);
            newTotalValue = inv.getTotalValue().subtract(deductedValueExact)
                    .max(BigDecimal.ZERO)
                    .setScale(AverageCostService.VALUE_SCALE, RoundingMode.HALF_UP);
        }

        inv.setQuantity(newQty);
        inv.setTotalValue(newTotalValue);
        inventoryRepository.saveAndFlush(inv);

        InventoryMovement movement = InventoryMovement.builder()
                .store(store)
                .inventory(inv)
                .movementType(movementType)
                .quantityBefore(qtyBefore)
                .quantityChange(baseQuantityToDeduct.negate().setScale(AverageCostService.QUANTITY_SCALE, RoundingMode.HALF_UP))
                .quantityAfter(newQty)
                .costBefore(avgCost)
                .costAfter(avgCost)
                .referenceType(referenceType)
                .referenceId(referenceId)
                .referenceCode(referenceCode)
                .note(note)
                .createdBy(actor)
                .createdAt(now)
                .build();
        movementRepository.save(movement);

        return new DeductionOutcome(
                qtyBefore,
                newQty,
                avgCost,
                deductedValueExact,
                deductedValueExact.setScale(2, RoundingMode.HALF_UP)
        );
    }

    private AppException insufficientStockError(
            String itemName,
            BigDecimal available,
            BigDecimal required,
            String unitName
    ) {
        return new AppException(
                HttpStatus.CONFLICT,
                ErrorCode.INSUFFICIENT_STOCK,
                String.format(
                        "Không đủ tồn kho cho '%s': hiện có %s %s, cần xuất %s %s",
                        itemName,
                        available.stripTrailingZeros().toPlainString(),
                        unitName,
                        required.stripTrailingZeros().toPlainString(),
                        unitName
                )
        );
    }

    public record SoldProductLine(long lineIndex, Product product, BigDecimal quantity) {
    }

    private record PendingTarget(int type, Long targetId, long lineIndex, String label, BigDecimal baseQty) {
    }

    public record DeductionOutcome(
            BigDecimal quantityBefore,
            BigDecimal quantityAfter,
            BigDecimal unitCost,
            BigDecimal totalCostExact,
            BigDecimal totalCostVnd
    ) {
    }
}
