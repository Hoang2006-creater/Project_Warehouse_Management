package com.soquay.modules.ingredient.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.dto.PageResponse;
import com.soquay.common.exception.AppException;
import com.soquay.modules.ingredient.dto.request.IngredientStatusUpdateRequest;
import com.soquay.modules.ingredient.dto.request.IngredientUpsertRequest;
import com.soquay.modules.ingredient.dto.response.IngredientListResponse;
import com.soquay.modules.ingredient.dto.response.IngredientResponse;
import com.soquay.modules.ingredient.entity.Ingredient;
import com.soquay.modules.ingredient.enums.IngredientStatus;
import com.soquay.modules.ingredient.repository.IngredientRepository;
import com.soquay.modules.inventory.entity.Inventory;
import com.soquay.modules.inventory.enums.StockLevelStatus;
import com.soquay.modules.inventory.repository.InventoryRepository;
import com.soquay.modules.inventory.service.AverageCostService;
import com.soquay.modules.stockreceipt.repository.StockReceiptItemRepository;
import com.soquay.modules.store.entity.Store;
import com.soquay.modules.store.service.CodeSequenceService;
import com.soquay.modules.store.service.StoreService;
import com.soquay.modules.unit.entity.Unit;
import com.soquay.modules.unit.service.UnitService;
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
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class IngredientService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "createdAt", "updatedAt", "code", "name", "minimumStock", "status"
    );

    private final IngredientRepository ingredientRepository;
    private final InventoryRepository inventoryRepository;
    private final StockReceiptItemRepository stockReceiptItemRepository;
    private final StoreService storeService;
    private final UnitService unitService;
    private final CodeSequenceService codeSequenceService;
    private final AverageCostService averageCostService;

    @Transactional(readOnly = true)
    public IngredientListResponse listIngredients(
            Long ownerId,
            String keyword,
            IngredientStatus status,
            Long unitId,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        String safeSortField = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "createdAt";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(direction, safeSortField).and(Sort.by(Sort.Direction.DESC, "id")));

        Specification<Ingredient> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("store").get("id"), store.getId()));
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("code")), pattern)
                ));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (unitId != null) {
                predicates.add(cb.equal(root.get("unit").get("id"), unitId));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Ingredient> ingredientPage = ingredientRepository.findAll(spec, pageable);

        // Batch-fetch inventories for all store ingredients (avoids N+1 queries and enables accurate KPIs)
        List<Ingredient> allStoreIngredients = ingredientRepository.findAllActiveByStoreWithUnit(store.getId());
        List<Long> allIds = allStoreIngredients.stream().map(Ingredient::getId).toList();
        Map<Long, Inventory> inventoryByIngredientId = new HashMap<>();
        if (!allIds.isEmpty()) {
            for (Inventory inv : inventoryRepository.findAllByStoreIdAndIngredientIdIn(store.getId(), allIds)) {
                if (inv.getIngredient() != null) {
                    inventoryByIngredientId.put(inv.getIngredient().getId(), inv);
                }
            }
        }

        long totalCount = allStoreIngredients.size();
        long activeCount = 0;
        long lowStockCount = 0;
        long outOfStockCount = 0;

        for (Ingredient ing : allStoreIngredients) {
            if (ing.getStatus() == IngredientStatus.ACTIVE) {
                activeCount++;
            }
            Inventory inv = inventoryByIngredientId.get(ing.getId());
            BigDecimal qty = inv != null ? inv.getQuantity() : BigDecimal.ZERO;
            StockLevelStatus level = averageCostService.evaluateStockLevel(qty, ing.getMinimumStock());
            if (level == StockLevelStatus.OUT_OF_STOCK) {
                outOfStockCount++;
            } else if (level == StockLevelStatus.LOW_STOCK) {
                lowStockCount++;
            }
        }

        Page<IngredientResponse> responsePage = ingredientPage.map(ing ->
                toResponse(ing, inventoryByIngredientId.get(ing.getId()), false));

        return new IngredientListResponse(
                PageResponse.from(responsePage),
                totalCount,
                activeCount,
                lowStockCount,
                outOfStockCount
        );
    }

    @Transactional(readOnly = true)
    public IngredientResponse getIngredient(Long ownerId, Long ingredientId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Ingredient ingredient = requireOwnedIngredient(ingredientId, store.getId());
        Inventory inv = inventoryRepository.findByStoreIdAndIngredientId(store.getId(), ingredient.getId()).orElse(null);
        boolean hasHistory = stockReceiptItemRepository.existsByIngredientId(ingredient.getId());
        return toResponse(ingredient, inv, hasHistory);
    }

    @Transactional
    public IngredientResponse createIngredient(Long ownerId, IngredientUpsertRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Unit unit = unitService.findEntityById(request.unitId());
        String code = resolveAndValidateCode(store.getId(), request.code(), null);
        BigDecimal minStock = request.minimumStock() != null
                ? request.minimumStock().setScale(6, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(6, RoundingMode.HALF_UP);

        Ingredient ingredient = Ingredient.builder()
                .store(store)
                .unit(unit)
                .code(code)
                .name(request.name().trim())
                .description(trimToNull(request.description()))
                .imageUrl(trimToNull(request.imageUrl()))
                .minimumStock(minStock)
                .status(request.status() != null ? request.status() : IngredientStatus.ACTIVE)
                .activeMarker(1)
                .build();

        Ingredient saved = ingredientRepository.saveAndFlush(ingredient);
        return toResponse(saved, null, false);
    }

    @Transactional
    public IngredientResponse updateIngredient(Long ownerId, Long ingredientId, IngredientUpsertRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Ingredient ingredient = requireOwnedIngredient(ingredientId, store.getId());
        boolean hasHistory = stockReceiptItemRepository.existsByIngredientId(ingredient.getId());

        if (!ingredient.getUnit().getId().equals(request.unitId()) && hasHistory) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.INGREDIENT_UNIT_LOCKED,
                    "Không thể thay đổi đơn vị tính gốc vì nguyên liệu đã có lịch sử nhập kho",
                    Map.of("unitId", "Không thể thay đổi đơn vị tính khi đã có lịch sử nhập kho"));
        }

        Unit unit = unitService.findEntityById(request.unitId());
        String code = resolveAndValidateCode(store.getId(), request.code(), ingredient.getId());

        ingredient.setCode(code);
        ingredient.setName(request.name().trim());
        ingredient.setUnit(unit);
        ingredient.setDescription(trimToNull(request.description()));
        ingredient.setImageUrl(trimToNull(request.imageUrl()));
        if (request.minimumStock() != null) {
            ingredient.setMinimumStock(request.minimumStock().setScale(6, RoundingMode.HALF_UP));
        }
        if (request.status() != null) {
            ingredient.setStatus(request.status());
        }

        Ingredient saved = ingredientRepository.saveAndFlush(ingredient);
        Inventory inv = inventoryRepository.findByStoreIdAndIngredientId(store.getId(), saved.getId()).orElse(null);
        return toResponse(saved, inv, hasHistory);
    }

    @Transactional
    public IngredientResponse updateStatus(Long ownerId, Long ingredientId, IngredientStatusUpdateRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Ingredient ingredient = requireOwnedIngredient(ingredientId, store.getId());
        ingredient.setStatus(request.status());
        Ingredient saved = ingredientRepository.saveAndFlush(ingredient);
        Inventory inv = inventoryRepository.findByStoreIdAndIngredientId(store.getId(), saved.getId()).orElse(null);
        boolean hasHistory = stockReceiptItemRepository.existsByIngredientId(saved.getId());
        return toResponse(saved, inv, hasHistory);
    }

    @Transactional
    public void deleteIngredient(Long ownerId, Long ingredientId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Ingredient ingredient = requireOwnedIngredient(ingredientId, store.getId());

        Inventory inv = inventoryRepository.findByStoreIdAndIngredientId(store.getId(), ingredient.getId()).orElse(null);
        if (inv != null && inv.getQuantity().compareTo(BigDecimal.ZERO) > 0) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.INGREDIENT_HAS_STOCK,
                    "Không thể xóa nguyên liệu đang còn tồn kho. Chỉ có thể ngừng sử dụng hoặc xóa khi tồn kho bằng 0.");
        }

        ingredient.softDelete(Instant.now());
        ingredientRepository.saveAndFlush(ingredient);
    }

    private Ingredient requireOwnedIngredient(Long ingredientId, Long storeId) {
        Ingredient ingredient = ingredientRepository.findByIdAndDeletedAtIsNullWithUnit(ingredientId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.INGREDIENT_NOT_FOUND,
                        "Không tìm thấy nguyên liệu"));
        if (!ingredient.getStore().getId().equals(storeId)) {
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.FORBIDDEN,
                    "Bạn không có quyền truy cập nguyên liệu của cửa hàng khác");
        }
        return ingredient;
    }

    private String resolveAndValidateCode(Long storeId, String requestedCode, Long excludeId) {
        if (requestedCode != null && !requestedCode.isBlank()) {
            String normalized = requestedCode.trim().toUpperCase(Locale.ROOT);
            boolean exists = (excludeId == null)
                    ? ingredientRepository.existsByStoreIdAndCodeAndDeletedAtIsNull(storeId, normalized)
                    : ingredientRepository.existsByStoreIdAndCodeAndDeletedAtIsNullAndIdNot(storeId, normalized, excludeId);
            if (exists) {
                throw new AppException(
                        HttpStatus.CONFLICT,
                        ErrorCode.INGREDIENT_CODE_ALREADY_EXISTS,
                        "Mã nguyên liệu đã tồn tại trong cửa hàng",
                        Map.of("code", "Mã nguyên liệu đã tồn tại trong cửa hàng"));
            }
            return normalized;
        }
        for (int attempt = 0; attempt < 20; attempt++) {
            String candidate = codeSequenceService.nextIngredientCode(storeId);
            if (!ingredientRepository.existsByStoreIdAndCodeAndDeletedAtIsNull(storeId, candidate)) {
                return candidate;
            }
        }
        throw new AppException(
                HttpStatus.INTERNAL_SERVER_ERROR,
                ErrorCode.INTERNAL_SERVER_ERROR,
                "Không thể tạo mã nguyên liệu tự động, vui lòng thử lại");
    }

    private IngredientResponse toResponse(Ingredient ingredient, Inventory inv, boolean hasHistory) {
        BigDecimal qty = inv != null ? inv.getQuantity() : BigDecimal.ZERO;
        BigDecimal avgCost = inv != null ? inv.getAverageCost() : BigDecimal.ZERO;
        BigDecimal totalVal = inv != null ? inv.getTotalValue() : BigDecimal.ZERO;
        StockLevelStatus stockLevel = averageCostService.evaluateStockLevel(qty, ingredient.getMinimumStock());

        return new IngredientResponse(
                ingredient.getId(),
                ingredient.getStore().getId(),
                ingredient.getCode(),
                ingredient.getName(),
                ingredient.getDescription(),
                ingredient.getImageUrl(),
                ingredient.getUnit().getId(),
                ingredient.getUnit().getCode(),
                ingredient.getUnit().getName(),
                ingredient.getUnit().getSymbol(),
                ingredient.getUnit().getUnitType().name(),
                ingredient.getMinimumStock(),
                qty,
                avgCost,
                totalVal,
                stockLevel.name(),
                inv != null ? inv.getId() : null,
                hasHistory,
                ingredient.getStatus().name(),
                ingredient.getCreatedAt(),
                ingredient.getUpdatedAt()
        );
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
