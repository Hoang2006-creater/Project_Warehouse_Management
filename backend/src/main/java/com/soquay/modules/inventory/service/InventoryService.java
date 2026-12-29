package com.soquay.modules.inventory.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.dto.PageResponse;
import com.soquay.common.exception.AppException;
import com.soquay.modules.ingredient.entity.Ingredient;
import com.soquay.modules.ingredient.repository.IngredientRepository;
import com.soquay.modules.inventory.dto.response.InventoryResponse;
import com.soquay.modules.inventory.dto.response.InventorySummaryResponse;
import com.soquay.modules.inventory.entity.Inventory;
import com.soquay.modules.inventory.enums.InventoryItemType;
import com.soquay.modules.inventory.enums.StockLevelStatus;
import com.soquay.modules.inventory.repository.InventoryRepository;
import com.soquay.modules.product.entity.Product;
import com.soquay.modules.product.repository.ProductRepository;
import com.soquay.modules.store.entity.Store;
import com.soquay.modules.store.service.StoreService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final ProductRepository productRepository;
    private final IngredientRepository ingredientRepository;
    private final StoreService storeService;
    private final AverageCostService averageCostService;

    public PageResponse<InventoryResponse> listInventory(
            Long ownerId,
            String keyword,
            InventoryItemType itemType,
            StockLevelStatus stockStatus,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        List<InventoryResponse> all = buildStoreInventoryView(store.getId());

        String lowerKeyword = (keyword != null && !keyword.isBlank())
                ? keyword.trim().toLowerCase(Locale.ROOT)
                : null;

        List<InventoryResponse> filtered = all.stream()
                .filter(item -> itemType == null || itemType.name().equals(item.itemType()))
                .filter(item -> stockStatus == null || stockStatus.name().equals(item.stockStatus()))
                .filter(item -> lowerKeyword == null
                        || item.itemName().toLowerCase(Locale.ROOT).contains(lowerKeyword)
                        || item.itemCode().toLowerCase(Locale.ROOT).contains(lowerKeyword))
                .sorted(buildComparator(sortBy, sortDir))
                .toList();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        int totalElements = filtered.size();
        int totalPages = totalElements == 0 ? 0 : (int) Math.ceil((double) totalElements / safeSize);
        int fromIdx = Math.min(safePage * safeSize, totalElements);
        int toIdx = Math.min(fromIdx + safeSize, totalElements);

        return new PageResponse<>(
                filtered.subList(fromIdx, toIdx),
                safePage,
                safeSize,
                totalElements,
                totalPages,
                safePage + 1 < totalPages,
                safePage > 0
        );
    }

    public InventoryResponse getInventoryById(Long ownerId, Long inventoryId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Inventory inv = inventoryRepository.findByIdWithRelations(inventoryId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.INVENTORY_NOT_FOUND,
                        "Không tìm thấy bản ghi tồn kho"));
        if (!inv.getStore().getId().equals(store.getId())) {
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.FORBIDDEN,
                    "Bạn không có quyền xem dữ liệu tồn kho của cửa hàng khác");
        }
        return mapInventoryEntity(inv);
    }

    public InventorySummaryResponse getSummary(Long ownerId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        List<InventoryResponse> all = buildStoreInventoryView(store.getId());

        long directSaleCount = 0;
        long ingredientCount = 0;
        long lowStockCount = 0;
        long outOfStockCount = 0;
        BigDecimal totalValue = BigDecimal.ZERO;

        for (InventoryResponse item : all) {
            if (InventoryItemType.PRODUCT.name().equals(item.itemType())) {
                directSaleCount++;
            } else {
                ingredientCount++;
            }
            if (item.totalValue() != null) {
                totalValue = totalValue.add(item.totalValue());
            }
            if (StockLevelStatus.OUT_OF_STOCK.name().equals(item.stockStatus())) {
                outOfStockCount++;
            } else if (StockLevelStatus.LOW_STOCK.name().equals(item.stockStatus())) {
                lowStockCount++;
            }
        }

        return new InventorySummaryResponse(
                all.size(),
                directSaleCount,
                ingredientCount,
                totalValue.setScale(2, RoundingMode.HALF_UP),
                lowStockCount,
                outOfStockCount
        );
    }

    public List<InventoryResponse> getLowStockItems(Long ownerId, int limit) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        int safeLimit = Math.min(Math.max(1, limit), 100);
        return buildStoreInventoryView(store.getId()).stream()
                .filter(item -> StockLevelStatus.LOW_STOCK.name().equals(item.stockStatus())
                        || StockLevelStatus.OUT_OF_STOCK.name().equals(item.stockStatus()))
                .sorted(Comparator
                        .comparing((InventoryResponse r) -> StockLevelStatus.OUT_OF_STOCK.name().equals(r.stockStatus()) ? 0 : 1)
                        .thenComparing(InventoryResponse::quantity))
                .limit(safeLimit)
                .toList();
    }

    private List<InventoryResponse> buildStoreInventoryView(Long storeId) {
        List<Inventory> existing = inventoryRepository.findAllActiveByStoreWithRelations(storeId);
        Map<Long, Inventory> invByProductId = new HashMap<>();
        Map<Long, Inventory> invByIngredientId = new HashMap<>();
        for (Inventory inv : existing) {
            if (inv.getProduct() != null) {
                invByProductId.put(inv.getProduct().getId(), inv);
            } else if (inv.getIngredient() != null) {
                invByIngredientId.put(inv.getIngredient().getId(), inv);
            }
        }

        List<InventoryResponse> result = new ArrayList<>();

        for (Ingredient ing : ingredientRepository.findAllActiveByStoreWithUnit(storeId)) {
            Inventory inv = invByIngredientId.get(ing.getId());
            if (inv != null) {
                result.add(mapInventoryEntity(inv));
            } else {
                result.add(mapEmptyIngredient(ing));
            }
        }

        for (Product prod : productRepository.findAllDirectSaleByStoreWithRelations(storeId)) {
            Inventory inv = invByProductId.get(prod.getId());
            if (inv != null) {
                result.add(mapInventoryEntity(inv));
            } else {
                result.add(mapEmptyProduct(prod));
            }
        }

        return result;
    }

    private InventoryResponse mapInventoryEntity(Inventory inv) {
        if (inv.getIngredient() != null) {
            Ingredient ing = inv.getIngredient();
            StockLevelStatus status = averageCostService.evaluateStockLevel(inv.getQuantity(), ing.getMinimumStock());
            return new InventoryResponse(
                    inv.getId(),
                    inv.getStore().getId(),
                    InventoryItemType.INGREDIENT.name(),
                    null,
                    ing.getId(),
                    ing.getCode(),
                    ing.getName(),
                    "Nguyên liệu",
                    ing.getImageUrl(),
                    ing.getUnit().getId(),
                    ing.getUnit().getCode(),
                    ing.getUnit().getName(),
                    ing.getUnit().getSymbol(),
                    ing.getUnit().getUnitType().name(),
                    inv.getQuantity(),
                    ing.getMinimumStock(),
                    inv.getAverageCost(),
                    inv.getTotalValue(),
                    status.name(),
                    inv.getUpdatedAt()
            );
        }

        Product prod = inv.getProduct();
        StockLevelStatus status = averageCostService.evaluateStockLevel(inv.getQuantity(), prod.getMinimumStock());
        return new InventoryResponse(
                inv.getId(),
                inv.getStore().getId(),
                InventoryItemType.PRODUCT.name(),
                prod.getId(),
                null,
                prod.getSku(),
                prod.getName(),
                prod.getCategory() != null ? prod.getCategory().getName() : "Sản phẩm bán trực tiếp",
                prod.getImageUrl(),
                prod.getUnit().getId(),
                prod.getUnit().getCode(),
                prod.getUnit().getName(),
                prod.getUnit().getSymbol(),
                prod.getUnit().getUnitType().name(),
                inv.getQuantity(),
                prod.getMinimumStock(),
                inv.getAverageCost(),
                inv.getTotalValue(),
                status.name(),
                inv.getUpdatedAt()
        );
    }

    private InventoryResponse mapEmptyIngredient(Ingredient ing) {
        return new InventoryResponse(
                null,
                ing.getStore().getId(),
                InventoryItemType.INGREDIENT.name(),
                null,
                ing.getId(),
                ing.getCode(),
                ing.getName(),
                "Nguyên liệu",
                ing.getImageUrl(),
                ing.getUnit().getId(),
                ing.getUnit().getCode(),
                ing.getUnit().getName(),
                ing.getUnit().getSymbol(),
                ing.getUnit().getUnitType().name(),
                BigDecimal.ZERO,
                ing.getMinimumStock(),
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                StockLevelStatus.OUT_OF_STOCK.name(),
                ing.getUpdatedAt()
        );
    }

    private InventoryResponse mapEmptyProduct(Product prod) {
        return new InventoryResponse(
                null,
                prod.getStore().getId(),
                InventoryItemType.PRODUCT.name(),
                prod.getId(),
                null,
                prod.getSku(),
                prod.getName(),
                prod.getCategory() != null ? prod.getCategory().getName() : "Sản phẩm bán trực tiếp",
                prod.getImageUrl(),
                prod.getUnit().getId(),
                prod.getUnit().getCode(),
                prod.getUnit().getName(),
                prod.getUnit().getSymbol(),
                prod.getUnit().getUnitType().name(),
                BigDecimal.ZERO,
                prod.getMinimumStock(),
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                StockLevelStatus.OUT_OF_STOCK.name(),
                prod.getUpdatedAt()
        );
    }

    private Comparator<InventoryResponse> buildComparator(String sortBy, String sortDir) {
        Comparator<InventoryResponse> cmp = switch (sortBy == null ? "" : sortBy) {
            case "itemName" -> Comparator.comparing(InventoryResponse::itemName, String.CASE_INSENSITIVE_ORDER);
            case "quantity" -> Comparator.comparing(InventoryResponse::quantity);
            case "averageCost" -> Comparator.comparing(InventoryResponse::averageCost);
            case "totalValue" -> Comparator.comparing(InventoryResponse::totalValue);
            default -> Comparator.comparing(
                    InventoryResponse::updatedAt,
                    Comparator.nullsLast(Comparator.naturalOrder())
            );
        };
        return "asc".equalsIgnoreCase(sortDir) ? cmp : cmp.reversed();
    }
}
