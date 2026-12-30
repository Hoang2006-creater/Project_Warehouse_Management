package com.soquay.modules.stockissue.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.dto.PageResponse;
import com.soquay.common.exception.AppException;
import com.soquay.modules.ingredient.entity.Ingredient;
import com.soquay.modules.ingredient.repository.IngredientRepository;
import com.soquay.modules.inventory.enums.InventoryItemType;
import com.soquay.modules.inventory.service.StockDeductionService;
import com.soquay.modules.inventory.service.UnitConversionService;
import com.soquay.modules.inventorymovement.enums.MovementType;
import com.soquay.modules.product.entity.Product;
import com.soquay.modules.product.enums.ProductType;
import com.soquay.modules.product.repository.ProductRepository;
import com.soquay.modules.stockissue.dto.request.StockIssueCreateRequest;
import com.soquay.modules.stockissue.dto.request.StockIssueItemRequest;
import com.soquay.modules.stockissue.dto.response.StockIssueItemResponse;
import com.soquay.modules.stockissue.dto.response.StockIssueResponse;
import com.soquay.modules.stockissue.entity.StockIssue;
import com.soquay.modules.stockissue.entity.StockIssueItem;
import com.soquay.modules.stockissue.enums.StockIssueStatus;
import com.soquay.modules.stockissue.enums.StockIssueType;
import com.soquay.modules.stockissue.repository.StockIssueRepository;
import com.soquay.modules.store.entity.Store;
import com.soquay.modules.store.service.CodeSequenceService;
import com.soquay.modules.store.service.StoreService;
import com.soquay.modules.unit.entity.Unit;
import com.soquay.modules.unit.service.UnitService;
import com.soquay.modules.user.entity.User;
import com.soquay.modules.user.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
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
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class StockIssueService {

    private final StockIssueRepository stockIssueRepository;
    private final IngredientRepository ingredientRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final StoreService storeService;
    private final UnitService unitService;
    private final CodeSequenceService codeSequenceService;
    private final UnitConversionService unitConversionService;
    private final StockDeductionService stockDeductionService;

    @Transactional(readOnly = true)
    public PageResponse<StockIssueResponse> listIssues(
            Long ownerId,
            String keyword,
            StockIssueStatus status,
            StockIssueType issueType,
            int page,
            int size
    ) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Pageable pageable = PageRequest.of(
                Math.max(0, page),
                Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Direction.DESC, "createdAt", "id")
        );

        Specification<StockIssue> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("store").get("id"), store.getId()));
            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("issueCode")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("note"), "")), pattern)
                ));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (issueType != null) {
                predicates.add(cb.equal(root.get("issueType"), issueType));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<StockIssueResponse> resultPage = stockIssueRepository.findAll(spec, pageable)
                .map(issue -> toResponse(issue, false));
        return PageResponse.from(resultPage);
    }

    @Transactional(readOnly = true)
    public StockIssueResponse getIssue(Long ownerId, Long issueId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        StockIssue issue = stockIssueRepository.findByIdWithItems(issueId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND, ErrorCode.STOCK_ISSUE_NOT_FOUND, "Không tìm thấy phiếu xuất kho"));
        assertOwnership(issue, store.getId());
        return toResponse(issue, true);
    }

    @Transactional(rollbackFor = Exception.class)
    public StockIssueResponse createIssue(Long ownerId, StockIssueCreateRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        User actor = userRepository.findById(ownerId)
                .orElseThrow(() -> new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, "Không tìm thấy người dùng"));

        List<StockIssueItem> builtItems = buildItems(store.getId(), request.items());
        String code = codeSequenceService.nextStockIssueCode(store.getId());

        StockIssue issue = StockIssue.builder()
                .store(store)
                .issueCode(code)
                .issueType(request.issueType() != null ? request.issueType() : StockIssueType.MANUAL_OUT)
                .totalCost(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP))
                .note(request.note() != null && !request.note().isBlank() ? request.note().trim() : null)
                .status(StockIssueStatus.DRAFT)
                .createdBy(actor)
                .issuedAt(request.issuedAt() != null ? request.issuedAt() : Instant.now())
                .build();
        issue.replaceItems(builtItems);

        StockIssue saved = stockIssueRepository.saveAndFlush(issue);
        return toResponse(saved, true);
    }

    @Transactional(rollbackFor = Exception.class)
    public StockIssueResponse confirmIssue(Long ownerId, Long issueId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        User actor = userRepository.findById(ownerId)
                .orElseThrow(() -> new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, "Không tìm thấy người dùng"));

        StockIssue issue = stockIssueRepository.findByIdForUpdate(issueId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND, ErrorCode.STOCK_ISSUE_NOT_FOUND, "Không tìm thấy phiếu xuất kho"));
        assertOwnership(issue, store.getId());

        if (issue.getStatus() != StockIssueStatus.DRAFT) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.STOCK_ISSUE_INVALID_STATUS,
                    "Phiếu xuất kho đã được xác nhận hoặc đã hủy");
        }

        List<StockIssueItem> items = new ArrayList<>(issue.getItems());
        if (items.isEmpty()) {
            throw new AppException(HttpStatus.BAD_REQUEST, ErrorCode.STOCK_ISSUE_EMPTY, "Phiếu xuất kho không có mặt hàng nào");
        }

        items.sort(Comparator
                .comparingInt((StockIssueItem it) -> it.getIngredient() != null ? 1 : 0)
                .thenComparingLong(it -> it.getIngredient() != null ? it.getIngredient().getId() : it.getProduct().getId()));

        Instant now = Instant.now();
        BigDecimal totalCost = BigDecimal.ZERO;

        for (StockIssueItem item : items) {
            String note = "Xuất kho (" + issue.getIssueType().name() + ") theo phiếu " + issue.getIssueCode();
            StockDeductionService.DeductionOutcome outcome;
            if (item.getIngredient() != null) {
                outcome = stockDeductionService.deductIngredientBaseQty(
                        store, actor, item.getIngredient().getId(), item.getBaseQuantity(),
                        MovementType.STOCK_OUT, "STOCK_ISSUE", issue.getId(), issue.getIssueCode(), note, now);
            } else {
                outcome = stockDeductionService.deductDirectSaleProductBaseQty(
                        store, actor, item.getProduct().getId(), item.getBaseQuantity(),
                        MovementType.STOCK_OUT, "STOCK_ISSUE", issue.getId(), issue.getIssueCode(), note, now);
            }

            item.setUnitCost(outcome.unitCost());
            item.setTotalCost(outcome.totalCostVnd());
            item.setPreviousQuantity(outcome.quantityBefore());
            item.setNewQuantity(outcome.quantityAfter());
            totalCost = totalCost.add(outcome.totalCostVnd());
        }

        issue.setTotalCost(totalCost.setScale(2, RoundingMode.HALF_UP));
        issue.setStatus(StockIssueStatus.CONFIRMED);
        issue.setConfirmedAt(now);
        stockIssueRepository.saveAndFlush(issue);

        return getIssue(ownerId, issue.getId());
    }

    @Transactional(rollbackFor = Exception.class)
    public StockIssueResponse cancelIssue(Long ownerId, Long issueId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        StockIssue issue = stockIssueRepository.findByIdForUpdate(issueId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND, ErrorCode.STOCK_ISSUE_NOT_FOUND, "Không tìm thấy phiếu xuất kho"));
        assertOwnership(issue, store.getId());

        if (issue.getStatus() != StockIssueStatus.DRAFT) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.STOCK_ISSUE_INVALID_STATUS,
                    "Chỉ có thể hủy phiếu xuất kho ở trạng thái Nháp");
        }

        issue.setStatus(StockIssueStatus.CANCELLED);
        stockIssueRepository.saveAndFlush(issue);
        return getIssue(ownerId, issue.getId());
    }

    private List<StockIssueItem> buildItems(Long storeId, List<StockIssueItemRequest> requests) {
        List<StockIssueItem> list = new ArrayList<>();
        for (StockIssueItemRequest req : requests) {
            boolean hasProduct = req.productId() != null;
            boolean hasIngredient = req.ingredientId() != null;
            if (hasProduct == hasIngredient) {
                throw new AppException(
                        HttpStatus.BAD_REQUEST,
                        ErrorCode.VALIDATION_ERROR,
                        "Mỗi dòng xuất kho phải chọn đúng một nguyên liệu hoặc một sản phẩm bán trực tiếp");
            }

            Unit inputUnit = unitService.findEntityById(req.unitId());
            Product product = null;
            Ingredient ingredient = null;
            Unit baseUnit;
            String name;

            if (hasProduct) {
                product = productRepository.findByIdAndDeletedAtIsNullWithRelations(req.productId())
                        .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, ErrorCode.PRODUCT_NOT_FOUND, "Không tìm thấy sản phẩm"));
                if (!product.getStore().getId().equals(storeId)) {
                    throw new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền xuất sản phẩm của cửa hàng khác");
                }
                if (product.getProductType() != ProductType.DIRECT_SALE) {
                    throw new AppException(
                            HttpStatus.BAD_REQUEST,
                            ErrorCode.PRODUCT_NOT_DIRECT_SALE,
                            "Sản phẩm pha chế không xuất kho trực tiếp, vui lòng xuất theo nguyên liệu");
                }
                baseUnit = product.getUnit();
                name = product.getName();
            } else {
                ingredient = ingredientRepository.findByIdAndDeletedAtIsNullWithUnit(req.ingredientId())
                        .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, ErrorCode.INGREDIENT_NOT_FOUND, "Không tìm thấy nguyên liệu"));
                if (!ingredient.getStore().getId().equals(storeId)) {
                    throw new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền xuất nguyên liệu của cửa hàng khác");
                }
                baseUnit = ingredient.getUnit();
                name = ingredient.getName();
            }

            BigDecimal factor = unitConversionService.resolveFactor(
                    storeId,
                    product != null ? product.getId() : null,
                    ingredient != null ? ingredient.getId() : null,
                    inputUnit,
                    baseUnit);
            BigDecimal qty = req.quantity().setScale(6, RoundingMode.HALF_UP);
            BigDecimal baseQty = qty.multiply(factor).setScale(6, RoundingMode.HALF_UP);

            list.add(StockIssueItem.builder()
                    .product(product)
                    .ingredient(ingredient)
                    .unit(inputUnit)
                    .baseUnit(baseUnit)
                    .itemNameSnapshot(name)
                    .unitNameSnapshot(inputUnit.getName())
                    .baseUnitNameSnapshot(baseUnit.getName())
                    .quantity(qty)
                    .conversionFactor(factor)
                    .baseQuantity(baseQty)
                    .unitCost(BigDecimal.ZERO)
                    .totalCost(BigDecimal.ZERO)
                    .build());
        }
        return list;
    }

    private void assertOwnership(StockIssue issue, Long storeId) {
        if (!issue.getStore().getId().equals(storeId)) {
            throw new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền truy cập phiếu xuất kho của cửa hàng khác");
        }
    }

    private StockIssueResponse toResponse(StockIssue issue, boolean includeItems) {
        List<StockIssueItemResponse> items = includeItems
                ? issue.getItems().stream().map(this::toItemResponse).toList()
                : null;
        return new StockIssueResponse(
                issue.getId(),
                issue.getStore().getId(),
                issue.getIssueCode(),
                issue.getIssueType().name(),
                issue.getTotalCost(),
                issue.getItems().size(),
                issue.getNote(),
                issue.getStatus().name(),
                issue.getCreatedBy().getId(),
                issue.getCreatedBy().getFullName(),
                issue.getIssuedAt(),
                issue.getConfirmedAt(),
                issue.getCreatedAt(),
                issue.getUpdatedAt(),
                items
        );
    }

    private StockIssueItemResponse toItemResponse(StockIssueItem item) {
        boolean isIngredient = item.getIngredient() != null;
        return new StockIssueItemResponse(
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
                item.getUnitCost(),
                item.getTotalCost(),
                item.getPreviousQuantity(),
                item.getNewQuantity()
        );
    }
}
