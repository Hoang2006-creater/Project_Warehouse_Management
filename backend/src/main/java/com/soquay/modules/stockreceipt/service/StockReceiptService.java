package com.soquay.modules.stockreceipt.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.dto.PageResponse;
import com.soquay.common.exception.AppException;
import com.soquay.modules.ingredient.entity.Ingredient;
import com.soquay.modules.ingredient.repository.IngredientRepository;
import com.soquay.modules.inventory.entity.Inventory;
import com.soquay.modules.inventory.enums.InventoryItemType;
import com.soquay.modules.inventory.repository.InventoryRepository;
import com.soquay.modules.inventory.service.AverageCostService;
import com.soquay.modules.inventory.service.UnitConversionService;
import com.soquay.modules.inventorymovement.entity.InventoryMovement;
import com.soquay.modules.inventorymovement.enums.MovementType;
import com.soquay.modules.inventorymovement.repository.InventoryMovementRepository;
import com.soquay.modules.product.entity.Product;
import com.soquay.modules.product.enums.ProductType;
import com.soquay.modules.product.repository.ProductRepository;
import com.soquay.modules.stockreceipt.dto.request.StockReceiptItemRequest;
import com.soquay.modules.stockreceipt.dto.request.StockReceiptUpsertRequest;
import com.soquay.modules.stockreceipt.dto.response.StockReceiptItemResponse;
import com.soquay.modules.stockreceipt.dto.response.StockReceiptResponse;
import com.soquay.modules.stockreceipt.entity.StockReceipt;
import com.soquay.modules.stockreceipt.entity.StockReceiptItem;
import com.soquay.modules.stockreceipt.enums.PaymentMethod;
import com.soquay.modules.stockreceipt.enums.StockReceiptStatus;
import com.soquay.modules.stockreceipt.repository.StockReceiptRepository;
import com.soquay.modules.store.entity.Store;
import com.soquay.modules.store.service.CodeSequenceService;
import com.soquay.modules.store.service.StoreService;
import com.soquay.modules.unit.entity.Unit;
import com.soquay.modules.unit.service.UnitService;
import com.soquay.modules.user.entity.User;
import com.soquay.modules.user.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
public class StockReceiptService {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final StockReceiptRepository stockReceiptRepository;
    private final InventoryRepository inventoryRepository;
    private final InventoryMovementRepository movementRepository;
    private final ProductRepository productRepository;
    private final IngredientRepository ingredientRepository;
    private final UserRepository userRepository;
    private final StoreService storeService;
    private final UnitService unitService;
    private final CodeSequenceService codeSequenceService;
    private final UnitConversionService unitConversionService;
    private final AverageCostService averageCostService;

    @Transactional(readOnly = true)
    public PageResponse<StockReceiptResponse> listReceipts(
            Long ownerId,
            String keyword,
            StockReceiptStatus status,
            LocalDate fromDate,
            LocalDate toDate,
            int page,
            int size
    ) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt", "id"));

        Specification<StockReceipt> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("store").get("id"), store.getId()));

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("receiptCode")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("supplierName"), "")), pattern)
                ));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (fromDate != null) {
                Instant start = fromDate.atStartOfDay(VIETNAM_ZONE).toInstant();
                predicates.add(cb.greaterThanOrEqualTo(root.get("receivedAt"), start));
            }
            if (toDate != null) {
                Instant endExclusive = toDate.plusDays(1).atStartOfDay(VIETNAM_ZONE).toInstant();
                predicates.add(cb.lessThan(root.get("receivedAt"), endExclusive));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<StockReceiptResponse> resultPage = stockReceiptRepository.findAll(spec, pageable)
                .map(r -> toResponse(r, false));
        return PageResponse.from(resultPage);
    }

    @Transactional(readOnly = true)
    public StockReceiptResponse getReceipt(Long ownerId, Long receiptId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        StockReceipt receipt = stockReceiptRepository.findByIdWithItems(receiptId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.STOCK_RECEIPT_NOT_FOUND,
                        "Không tìm thấy phiếu nhập kho"));
        assertReceiptOwnership(receipt, store.getId());
        return toResponse(receipt, true);
    }

    @Transactional(rollbackFor = Exception.class)
    public StockReceiptResponse createReceipt(Long ownerId, StockReceiptUpsertRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        User creator = userRepository.findById(ownerId)
                .orElseThrow(() -> new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, "Không tìm thấy người dùng"));

        String idempotencyKey = trimToNull(request.idempotencyKey());
        if (idempotencyKey != null) {
            var existing = stockReceiptRepository.findByStoreIdAndIdempotencyKey(store.getId(), idempotencyKey);
            if (existing.isPresent()) {
                return toResponse(existing.get(), true);
            }
        }

        List<StockReceiptItem> builtItems = buildAndValidateItems(store.getId(), request.items());
        BigDecimal subtotal = computeReceiptSubtotal(builtItems);
        BigDecimal discount = validateAndNormalizeDiscount(request.discountAmount(), subtotal);
        allocateDiscountProportionally(builtItems, subtotal, discount);
        BigDecimal serverTotal = subtotal.subtract(discount).setScale(2, RoundingMode.HALF_UP);
        String receiptCode = codeSequenceService.nextStockReceiptCode(store.getId());

        StockReceipt receipt = StockReceipt.builder()
                .store(store)
                .receiptCode(receiptCode)
                .supplierName(trimToNull(request.supplierName()))
                .supplierPhone(trimToNull(request.supplierPhone()))
                .supplierInvoiceNumber(trimToNull(request.supplierInvoiceNumber()))
                .subtotal(subtotal)
                .discountAmount(discount)
                .totalAmount(serverTotal)
                .paymentMethod(request.paymentMethod() != null ? request.paymentMethod() : PaymentMethod.CASH)
                .note(trimToNull(request.note()))
                .status(StockReceiptStatus.DRAFT)
                .createdBy(creator)
                .idempotencyKey(idempotencyKey)
                .receivedAt(request.receivedAt() != null ? request.receivedAt() : Instant.now())
                .build();
        receipt.replaceItems(builtItems);

        StockReceipt saved = stockReceiptRepository.saveAndFlush(receipt);
        return toResponse(saved, true);
    }

    @Transactional(rollbackFor = Exception.class)
    public StockReceiptResponse updateReceipt(Long ownerId, Long receiptId, StockReceiptUpsertRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        StockReceipt receipt = stockReceiptRepository.findByIdForUpdate(receiptId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.STOCK_RECEIPT_NOT_FOUND,
                        "Không tìm thấy phiếu nhập kho"));
        assertReceiptOwnership(receipt, store.getId());

        if (receipt.getStatus() != StockReceiptStatus.DRAFT) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.STOCK_RECEIPT_INVALID_STATUS,
                    "Chỉ có thể chỉnh sửa phiếu nhập kho ở trạng thái Nháp (DRAFT)");
        }

        List<StockReceiptItem> builtItems = buildAndValidateItems(store.getId(), request.items());
        BigDecimal subtotal = computeReceiptSubtotal(builtItems);
        BigDecimal discount = validateAndNormalizeDiscount(request.discountAmount(), subtotal);
        allocateDiscountProportionally(builtItems, subtotal, discount);
        BigDecimal serverTotal = subtotal.subtract(discount).setScale(2, RoundingMode.HALF_UP);

        receipt.setSupplierName(trimToNull(request.supplierName()));
        receipt.setSupplierPhone(trimToNull(request.supplierPhone()));
        receipt.setSupplierInvoiceNumber(trimToNull(request.supplierInvoiceNumber()));
        if (request.receivedAt() != null) {
            receipt.setReceivedAt(request.receivedAt());
        }
        receipt.setSubtotal(subtotal);
        receipt.setDiscountAmount(discount);
        receipt.setTotalAmount(serverTotal);
        if (request.paymentMethod() != null) {
            receipt.setPaymentMethod(request.paymentMethod());
        }
        receipt.setNote(trimToNull(request.note()));
        receipt.replaceItems(builtItems);

        StockReceipt saved = stockReceiptRepository.saveAndFlush(receipt);
        return toResponse(saved, true);
    }

    /**
     * Atomically confirms a DRAFT stock receipt:
     * 1. Locks the receipt row (PESSIMISTIC_WRITE) to prevent duplicate/concurrent confirmations.
     * 2. Locks each target Product/Ingredient & Inventory row in deterministic sorted order to avoid deadlocks.
     * 3. Updates inventory quantity, weighted average cost, and total value using BigDecimal.
     * 4. Records immutable STOCK_IN inventory movement entries.
     * Any failure rolls back the entire transaction.
     */
    @Transactional(rollbackFor = Exception.class)
    public StockReceiptResponse confirmReceipt(Long ownerId, Long receiptId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        User actor = userRepository.findById(ownerId)
                .orElseThrow(() -> new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, "Không tìm thấy người dùng"));

        StockReceipt receipt = stockReceiptRepository.findByIdForUpdate(receiptId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.STOCK_RECEIPT_NOT_FOUND,
                        "Không tìm thấy phiếu nhập kho"));
        assertReceiptOwnership(receipt, store.getId());

        if (receipt.getStatus() == StockReceiptStatus.CONFIRMED) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.STOCK_RECEIPT_INVALID_STATUS,
                    "Phiếu nhập kho này đã được xác nhận trước đó");
        }
        if (receipt.getStatus() == StockReceiptStatus.CANCELLED) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.STOCK_RECEIPT_INVALID_STATUS,
                    "Không thể xác nhận phiếu nhập kho đã bị hủy");
        }

        List<StockReceiptItem> items = new ArrayList<>(receipt.getItems());
        if (items.isEmpty()) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.STOCK_RECEIPT_EMPTY,
                    "Phiếu nhập kho không có mặt hàng nào để xác nhận");
        }

        // Sort deterministically by (type, itemId) to prevent cross-receipt deadlocks
        items.sort(Comparator
                .comparingInt((StockReceiptItem it) -> it.getIngredient() != null ? 1 : 0)
                .thenComparingLong(it -> it.getIngredient() != null
                        ? it.getIngredient().getId()
                        : it.getProduct().getId()));

        Instant now = Instant.now();
        BigDecimal subtotal = computeReceiptSubtotal(items);
        BigDecimal discount = validateAndNormalizeDiscount(receipt.getDiscountAmount(), subtotal);
        allocateDiscountProportionally(items, subtotal, discount);
        BigDecimal recalculatedNetTotal = BigDecimal.ZERO;

        for (StockReceiptItem item : items) {
            Inventory inventory;
            if (item.getIngredient() != null) {
                Ingredient lockedIng = ingredientRepository.findByIdForUpdate(item.getIngredient().getId())
                        .orElseThrow(() -> new AppException(
                                HttpStatus.NOT_FOUND,
                                ErrorCode.INGREDIENT_NOT_FOUND,
                                "Nguyên liệu trong phiếu nhập không còn tồn tại"));
                if (!lockedIng.getStore().getId().equals(store.getId())) {
                    throw new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền nhập nguyên liệu của cửa hàng khác");
                }
                inventory = inventoryRepository.findByStoreIdAndIngredientIdForUpdate(store.getId(), lockedIng.getId())
                        .orElseGet(() -> inventoryRepository.saveAndFlush(Inventory.builder()
                                .store(store)
                                .ingredient(lockedIng)
                                .quantity(BigDecimal.ZERO)
                                .averageCost(BigDecimal.ZERO)
                                .totalValue(BigDecimal.ZERO)
                                .build()));
            } else {
                Product lockedProd = productRepository.findByIdForUpdate(item.getProduct().getId())
                        .orElseThrow(() -> new AppException(
                                HttpStatus.NOT_FOUND,
                                ErrorCode.PRODUCT_NOT_FOUND,
                                "Sản phẩm trong phiếu nhập không còn tồn tại"));
                if (!lockedProd.getStore().getId().equals(store.getId())) {
                    throw new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền nhập sản phẩm của cửa hàng khác");
                }
                if (lockedProd.getProductType() != ProductType.DIRECT_SALE) {
                    throw new AppException(
                            HttpStatus.BAD_REQUEST,
                            ErrorCode.PRODUCT_NOT_DIRECT_SALE,
                            "Sản phẩm '" + lockedProd.getName() + "' là sản phẩm pha chế, không thể nhập kho trực tiếp");
                }
                inventory = inventoryRepository.findByStoreIdAndProductIdForUpdate(store.getId(), lockedProd.getId())
                        .orElseGet(() -> inventoryRepository.saveAndFlush(Inventory.builder()
                                .store(store)
                                .product(lockedProd)
                                .quantity(BigDecimal.ZERO)
                                .averageCost(BigDecimal.ZERO)
                                .totalValue(BigDecimal.ZERO)
                                .build()));
            }

            BigDecimal qtyBefore = inventory.getQuantity();
            BigDecimal costBefore = inventory.getAverageCost();

            // Actual incoming cost = gross line total - proportionally allocated discount
            BigDecimal grossLineValue = item.getQuantity()
                    .multiply(item.getUnitPrice())
                    .setScale(AverageCostService.VALUE_SCALE, RoundingMode.HALF_UP);
            BigDecimal allocatedDisc = item.getAllocatedDiscount() != null
                    ? item.getAllocatedDiscount()
                    : BigDecimal.ZERO;
            BigDecimal incomingNetValue = grossLineValue.subtract(allocatedDisc)
                    .max(BigDecimal.ZERO)
                    .setScale(AverageCostService.VALUE_SCALE, RoundingMode.HALF_UP);

            AverageCostService.WeightedAverageResult calc = averageCostService.calculateStockIn(
                    inventory.getQuantity(),
                    inventory.getTotalValue(),
                    item.getBaseQuantity(),
                    incomingNetValue
            );

            inventory.setQuantity(calc.newQuantity());
            inventory.setAverageCost(calc.newAverageCost());
            inventory.setTotalValue(calc.newTotalValue());
            inventoryRepository.saveAndFlush(inventory);

            // Freeze pre/post inventory & average cost snapshots on the receipt line item
            item.setPreviousQuantity(qtyBefore);
            item.setPreviousAverageCost(costBefore);
            item.setNewQuantity(calc.newQuantity());
            item.setNewAverageCost(calc.newAverageCost());

            InventoryMovement movement = InventoryMovement.builder()
                    .store(store)
                    .inventory(inventory)
                    .movementType(MovementType.STOCK_IN)
                    .quantityBefore(qtyBefore)
                    .quantityChange(item.getBaseQuantity())
                    .quantityAfter(calc.newQuantity())
                    .costBefore(costBefore)
                    .costAfter(calc.newAverageCost())
                    .referenceType("STOCK_RECEIPT")
                    .referenceId(receipt.getId())
                    .referenceCode(receipt.getReceiptCode())
                    .note(buildMovementNote(receipt, item))
                    .createdBy(actor)
                    .createdAt(now)
                    .build();
            movementRepository.save(movement);

            recalculatedNetTotal = recalculatedNetTotal.add(item.getNetTotalPrice());
        }

        receipt.setSubtotal(subtotal);
        receipt.setDiscountAmount(discount);
        receipt.setTotalAmount(recalculatedNetTotal.setScale(2, RoundingMode.HALF_UP));
        receipt.setStatus(StockReceiptStatus.CONFIRMED);
        receipt.setConfirmedAt(now);
        stockReceiptRepository.saveAndFlush(receipt);
        movementRepository.flush();

        log.info("Confirmed stock receipt code={} storeId={} total={}", receipt.getReceiptCode(), store.getId(), receipt.getTotalAmount());
        return getReceipt(ownerId, receipt.getId());
    }

    @Transactional(rollbackFor = Exception.class)
    public StockReceiptResponse cancelReceipt(Long ownerId, Long receiptId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        StockReceipt receipt = stockReceiptRepository.findByIdForUpdate(receiptId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.STOCK_RECEIPT_NOT_FOUND,
                        "Không tìm thấy phiếu nhập kho"));
        assertReceiptOwnership(receipt, store.getId());

        if (receipt.getStatus() != StockReceiptStatus.DRAFT) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.STOCK_RECEIPT_INVALID_STATUS,
                    "Chỉ có thể hủy phiếu nhập kho ở trạng thái Nháp (DRAFT)");
        }

        receipt.setStatus(StockReceiptStatus.CANCELLED);
        stockReceiptRepository.saveAndFlush(receipt);
        return getReceipt(ownerId, receipt.getId());
    }

    private List<StockReceiptItem> buildAndValidateItems(Long storeId, List<StockReceiptItemRequest> itemRequests) {
        if (itemRequests == null || itemRequests.isEmpty()) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.STOCK_RECEIPT_EMPTY,
                    "Phiếu nhập kho phải có ít nhất một mặt hàng");
        }

        List<StockReceiptItem> result = new ArrayList<>();
        for (StockReceiptItemRequest req : itemRequests) {
            boolean hasProduct = req.productId() != null;
            boolean hasIngredient = req.ingredientId() != null;
            if (hasProduct == hasIngredient) {
                throw new AppException(
                        HttpStatus.BAD_REQUEST,
                        ErrorCode.VALIDATION_ERROR,
                        "Mỗi dòng nhập kho phải chọn đúng một sản phẩm bán trực tiếp hoặc một nguyên liệu");
            }

            Unit inputUnit = unitService.findEntityById(req.unitId());
            Product product = null;
            Ingredient ingredient = null;
            Unit baseUnit;
            String itemName;

            if (hasProduct) {
                product = productRepository.findByIdAndDeletedAtIsNullWithRelations(req.productId())
                        .orElseThrow(() -> new AppException(
                                HttpStatus.NOT_FOUND,
                                ErrorCode.PRODUCT_NOT_FOUND,
                                "Không tìm thấy sản phẩm nhập kho"));
                if (!product.getStore().getId().equals(storeId)) {
                    throw new AppException(
                            HttpStatus.FORBIDDEN,
                            ErrorCode.FORBIDDEN,
                            "Không được phép nhập sản phẩm thuộc cửa hàng khác");
                }
                if (product.getProductType() != ProductType.DIRECT_SALE) {
                    throw new AppException(
                            HttpStatus.BAD_REQUEST,
                            ErrorCode.PRODUCT_NOT_DIRECT_SALE,
                            "Sản phẩm '" + product.getName() + "' là sản phẩm pha chế/chế biến. Vui lòng nhập kho theo nguyên liệu.");
                }
                baseUnit = product.getUnit();
                itemName = product.getName();
            } else {
                ingredient = ingredientRepository.findByIdAndDeletedAtIsNullWithUnit(req.ingredientId())
                        .orElseThrow(() -> new AppException(
                                HttpStatus.NOT_FOUND,
                                ErrorCode.INGREDIENT_NOT_FOUND,
                                "Không tìm thấy nguyên liệu nhập kho"));
                if (!ingredient.getStore().getId().equals(storeId)) {
                    throw new AppException(
                            HttpStatus.FORBIDDEN,
                            ErrorCode.FORBIDDEN,
                            "Không được phép nhập nguyên liệu thuộc cửa hàng khác");
                }
                baseUnit = ingredient.getUnit();
                itemName = ingredient.getName();
            }

            UnitConversionService.ConversionResult conv = unitConversionService.convertToBaseUnit(
                    storeId,
                    product != null ? product.getId() : null,
                    ingredient != null ? ingredient.getId() : null,
                    inputUnit,
                    baseUnit,
                    req.quantity(),
                    req.unitPrice()
            );

            result.add(StockReceiptItem.builder()
                    .product(product)
                    .ingredient(ingredient)
                    .unit(inputUnit)
                    .baseUnit(baseUnit)
                    .itemNameSnapshot(itemName)
                    .unitNameSnapshot(inputUnit.getName())
                    .baseUnitNameSnapshot(baseUnit.getName())
                    .quantity(conv.inputQuantity())
                    .conversionFactor(conv.conversionFactor())
                    .baseQuantity(conv.baseQuantity())
                    .unitPrice(conv.inputUnitPrice())
                    .baseUnitPrice(conv.baseUnitPrice())
                    .totalPrice(conv.totalPrice())
                    .allocatedDiscount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP))
                    .netTotalPrice(conv.totalPrice())
                    .build());
        }
        return result;
    }

    private BigDecimal computeReceiptSubtotal(List<StockReceiptItem> items) {
        return items.stream()
                .map(StockReceiptItem::getTotalPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal validateAndNormalizeDiscount(BigDecimal rawDiscount, BigDecimal subtotal) {
        BigDecimal discount = rawDiscount == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : rawDiscount.setScale(2, RoundingMode.HALF_UP);
        if (discount.compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Chiết khấu phiếu nhập không được âm");
        }
        if (discount.compareTo(subtotal) > 0) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Chiết khấu không được lớn hơn tổng tiền hàng");
        }
        return discount;
    }

    /**
     * Proportionally allocates receipt-level discount across line items so that
     * sum(item.allocatedDiscount) == receipt.discountAmount exactly.
     */
    private void allocateDiscountProportionally(
            List<StockReceiptItem> items,
            BigDecimal subtotal,
            BigDecimal discount
    ) {
        BigDecimal zero2 = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        if (items.isEmpty() || discount.compareTo(BigDecimal.ZERO) == 0 || subtotal.compareTo(BigDecimal.ZERO) == 0) {
            for (StockReceiptItem item : items) {
                item.setAllocatedDiscount(zero2);
                item.setNetTotalPrice(item.getTotalPrice().setScale(2, RoundingMode.HALF_UP));
            }
            return;
        }

        BigDecimal allocatedSoFar = zero2;
        int lastPositiveIdx = items.size() - 1;
        for (int i = items.size() - 1; i >= 0; i--) {
            if (items.get(i).getTotalPrice().compareTo(BigDecimal.ZERO) > 0) {
                lastPositiveIdx = i;
                break;
            }
        }

        for (int i = 0; i < items.size(); i++) {
            StockReceiptItem item = items.get(i);
            BigDecimal lineTotal = item.getTotalPrice().setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineDiscount;
            if (i == lastPositiveIdx) {
                lineDiscount = discount.subtract(allocatedSoFar).setScale(2, RoundingMode.HALF_UP);
                if (lineDiscount.compareTo(BigDecimal.ZERO) < 0) {
                    lineDiscount = zero2;
                }
                if (lineDiscount.compareTo(lineTotal) > 0) {
                    lineDiscount = lineTotal;
                }
            } else if (lineTotal.compareTo(BigDecimal.ZERO) <= 0) {
                lineDiscount = zero2;
            } else {
                lineDiscount = discount.multiply(lineTotal)
                        .divide(subtotal, 2, RoundingMode.HALF_UP);
                if (lineDiscount.compareTo(lineTotal) > 0) {
                    lineDiscount = lineTotal;
                }
                allocatedSoFar = allocatedSoFar.add(lineDiscount);
            }
            item.setAllocatedDiscount(lineDiscount);
            item.setNetTotalPrice(lineTotal.subtract(lineDiscount).setScale(2, RoundingMode.HALF_UP));
        }
    }

    private void assertReceiptOwnership(StockReceipt receipt, Long storeId) {
        if (!receipt.getStore().getId().equals(storeId)) {
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.FORBIDDEN,
                    "Bạn không có quyền truy cập phiếu nhập kho của cửa hàng khác");
        }
    }

    private String buildMovementNote(StockReceipt receipt, StockReceiptItem item) {
        StringBuilder sb = new StringBuilder("Nhập kho theo phiếu ").append(receipt.getReceiptCode());
        if (receipt.getSupplierName() != null && !receipt.getSupplierName().isBlank()) {
            sb.append(" - NCC: ").append(receipt.getSupplierName());
        }
        if (item.getConversionFactor().compareTo(BigDecimal.ONE) != 0) {
            sb.append(" (Quy đổi ")
                    .append(item.getQuantity().stripTrailingZeros().toPlainString())
                    .append(" ")
                    .append(item.getUnitNameSnapshot())
                    .append(" → ")
                    .append(item.getBaseQuantity().stripTrailingZeros().toPlainString())
                    .append(" ")
                    .append(item.getBaseUnitNameSnapshot())
                    .append(")");
        }
        return sb.toString();
    }

    private StockReceiptResponse toResponse(StockReceipt receipt, boolean includeItems) {
        List<StockReceiptItemResponse> itemResponses = includeItems
                ? receipt.getItems().stream().map(this::toItemResponse).toList()
                : null;
        return new StockReceiptResponse(
                receipt.getId(),
                receipt.getStore().getId(),
                receipt.getReceiptCode(),
                receipt.getSupplierName(),
                receipt.getSupplierPhone(),
                receipt.getSupplierInvoiceNumber(),
                receipt.getSubtotal(),
                receipt.getDiscountAmount(),
                receipt.getTotalAmount(),
                receipt.getPaymentMethod() != null ? receipt.getPaymentMethod().name() : PaymentMethod.CASH.name(),
                receipt.getItems().size(),
                receipt.getNote(),
                receipt.getStatus().name(),
                receipt.getCreatedBy().getId(),
                receipt.getCreatedBy().getFullName(),
                receipt.getReceivedAt(),
                receipt.getConfirmedAt(),
                receipt.getCreatedAt(),
                receipt.getUpdatedAt(),
                itemResponses
        );
    }

    private StockReceiptItemResponse toItemResponse(StockReceiptItem item) {
        boolean isIngredient = item.getIngredient() != null;
        return new StockReceiptItemResponse(
                item.getId(),
                isIngredient ? InventoryItemType.INGREDIENT.name() : InventoryItemType.PRODUCT.name(),
                item.getProduct() != null ? item.getProduct().getId() : null,
                item.getIngredient() != null ? item.getIngredient().getId() : null,
                item.getItemNameSnapshot(),
                item.getUnit().getId(),
                item.getUnitNameSnapshot(),
                item.getBaseUnit().getId(),
                item.getBaseUnitNameSnapshot(),
                item.getQuantity(),
                item.getConversionFactor(),
                item.getBaseQuantity(),
                item.getUnitPrice(),
                item.getBaseUnitPrice(),
                item.getTotalPrice(),
                item.getAllocatedDiscount(),
                item.getNetTotalPrice(),
                item.getPreviousQuantity(),
                item.getPreviousAverageCost(),
                item.getNewQuantity(),
                item.getNewAverageCost()
        );
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
