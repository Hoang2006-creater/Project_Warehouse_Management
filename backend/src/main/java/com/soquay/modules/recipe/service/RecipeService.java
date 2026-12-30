package com.soquay.modules.recipe.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.modules.ingredient.entity.Ingredient;
import com.soquay.modules.ingredient.repository.IngredientRepository;
import com.soquay.modules.inventory.entity.Inventory;
import com.soquay.modules.inventory.repository.InventoryRepository;
import com.soquay.modules.inventory.service.UnitConversionService;
import com.soquay.modules.product.entity.Product;
import com.soquay.modules.product.enums.ProductType;
import com.soquay.modules.product.repository.ProductRepository;
import com.soquay.modules.recipe.dto.request.RecipeItemRequest;
import com.soquay.modules.recipe.dto.request.UpsertRecipeRequest;
import com.soquay.modules.recipe.dto.response.ProductRecipeSummaryResponse;
import com.soquay.modules.recipe.dto.response.RecipeItemResponse;
import com.soquay.modules.recipe.entity.ProductRecipe;
import com.soquay.modules.recipe.repository.ProductRecipeRepository;
import com.soquay.modules.store.entity.Store;
import com.soquay.modules.store.service.StoreService;
import com.soquay.modules.unit.entity.Unit;
import com.soquay.modules.unit.service.UnitService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RecipeService {

    private final ProductRecipeRepository recipeRepository;
    private final ProductRepository productRepository;
    private final IngredientRepository ingredientRepository;
    private final InventoryRepository inventoryRepository;
    private final StoreService storeService;
    private final UnitService unitService;
    private final UnitConversionService unitConversionService;

    @Transactional(readOnly = true)
    public List<ProductRecipeSummaryResponse> listMadeToOrderRecipes(Long ownerId, String keyword) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        List<Product> products = productRepository.findAllMadeToOrderByStoreWithRelations(store.getId());
        if (keyword != null && !keyword.isBlank()) {
            String q = keyword.trim().toLowerCase();
            products = products.stream()
                    .filter(p -> p.getName().toLowerCase().contains(q) || p.getSku().toLowerCase().contains(q))
                    .toList();
        }

        List<ProductRecipe> allRecipes = recipeRepository.findAllByStoreIdWithDetails(store.getId());
        Map<Long, List<ProductRecipe>> byProduct = allRecipes.stream()
                .collect(Collectors.groupingBy(r -> r.getProduct().getId()));

        Map<Long, Inventory> invByIngredient = loadIngredientInventoryMap(store.getId(), allRecipes);

        return products.stream()
                .map(p -> toSummary(p, byProduct.getOrDefault(p.getId(), List.of()), invByIngredient, true))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductRecipeSummaryResponse getRecipeByProduct(Long ownerId, Long productId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Product product = requireMadeToOrderProduct(store.getId(), productId);
        List<ProductRecipe> recipes = recipeRepository.findByStoreIdAndProductIdWithDetails(store.getId(), product.getId());
        Map<Long, Inventory> invByIngredient = loadIngredientInventoryMap(store.getId(), recipes);
        return toSummary(product, recipes, invByIngredient, true);
    }

    @Transactional(rollbackFor = Exception.class)
    public ProductRecipeSummaryResponse upsertRecipe(Long ownerId, Long productId, UpsertRecipeRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Product product = requireMadeToOrderProduct(store.getId(), productId);

        Set<Long> seenIngredientIds = new HashSet<>();
        List<ProductRecipe> toSave = new ArrayList<>();

        for (RecipeItemRequest req : request.items()) {
            if (!seenIngredientIds.add(req.ingredientId())) {
                throw new AppException(
                        HttpStatus.BAD_REQUEST,
                        ErrorCode.VALIDATION_ERROR,
                        "Mỗi nguyên liệu chỉ được xuất hiện một lần trong công thức của cùng một món");
            }
            Ingredient ingredient = ingredientRepository.findByIdAndDeletedAtIsNullWithUnit(req.ingredientId())
                    .orElseThrow(() -> new AppException(
                            HttpStatus.NOT_FOUND, ErrorCode.INGREDIENT_NOT_FOUND, "Không tìm thấy nguyên liệu trong công thức"));
            if (!ingredient.getStore().getId().equals(store.getId())) {
                throw new AppException(
                        HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không được phép dùng nguyên liệu thuộc cửa hàng khác");
            }

            Unit inputUnit = unitService.findEntityById(req.unitId());
            BigDecimal factor = unitConversionService.resolveFactor(
                    store.getId(), null, ingredient.getId(), inputUnit, ingredient.getUnit());
            BigDecimal qty = req.quantity().setScale(6, RoundingMode.HALF_UP);
            BigDecimal baseQty = qty.multiply(factor).setScale(6, RoundingMode.HALF_UP);

            toSave.add(ProductRecipe.builder()
                    .store(store)
                    .product(product)
                    .ingredient(ingredient)
                    .unit(inputUnit)
                    .quantity(qty)
                    .conversionFactor(factor)
                    .baseQuantity(baseQty)
                    .note(req.note() != null && !req.note().isBlank() ? req.note().trim() : null)
                    .build());
        }

        recipeRepository.deleteAllByStoreIdAndProductId(store.getId(), product.getId());
        if (!toSave.isEmpty()) {
            recipeRepository.saveAll(toSave);
            recipeRepository.flush();
        }

        List<ProductRecipe> saved = recipeRepository.findByStoreIdAndProductIdWithDetails(store.getId(), product.getId());
        Map<Long, Inventory> invByIngredient = loadIngredientInventoryMap(store.getId(), saved);
        return toSummary(product, saved, invByIngredient, true);
    }

    @Transactional(rollbackFor = Exception.class)
    public void deleteRecipe(Long ownerId, Long productId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Product product = requireMadeToOrderProduct(store.getId(), productId);
        recipeRepository.deleteAllByStoreIdAndProductId(store.getId(), product.getId());
    }

    private Product requireMadeToOrderProduct(Long storeId, Long productId) {
        Product product = productRepository.findByIdAndDeletedAtIsNullWithRelations(productId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND, ErrorCode.PRODUCT_NOT_FOUND, "Không tìm thấy sản phẩm"));
        if (!product.getStore().getId().equals(storeId)) {
            throw new AppException(
                    HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền truy cập công thức của cửa hàng khác");
        }
        if (product.getProductType() != ProductType.MADE_TO_ORDER) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.PRODUCT_NOT_MADE_TO_ORDER,
                    "Chỉ sản phẩm pha chế / chế biến (MADE_TO_ORDER) mới cần thiết lập công thức định lượng");
        }
        return product;
    }

    private Map<Long, Inventory> loadIngredientInventoryMap(Long storeId, List<ProductRecipe> recipes) {
        List<Long> ingIds = recipes.stream().map(r -> r.getIngredient().getId()).distinct().toList();
        if (ingIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, Inventory> map = new HashMap<>();
        for (Inventory inv : inventoryRepository.findAllByStoreIdAndIngredientIdIn(storeId, ingIds)) {
            if (inv.getIngredient() != null) {
                map.put(inv.getIngredient().getId(), inv);
            }
        }
        return map;
    }

    private ProductRecipeSummaryResponse toSummary(
            Product product,
            List<ProductRecipe> recipes,
            Map<Long, Inventory> invByIngredient,
            boolean includeItems
    ) {
        List<RecipeItemResponse> itemResponses = new ArrayList<>();
        BigDecimal totalUnitCost = BigDecimal.ZERO;

        for (ProductRecipe r : recipes) {
            Inventory inv = invByIngredient.get(r.getIngredient().getId());
            BigDecimal avgCost = inv != null ? inv.getAverageCost() : BigDecimal.ZERO;
            BigDecimal currentStock = inv != null ? inv.getQuantity() : BigDecimal.ZERO;
            BigDecimal lineCost = r.getBaseQuantity().multiply(avgCost).setScale(2, RoundingMode.HALF_UP);
            totalUnitCost = totalUnitCost.add(lineCost);

            if (includeItems) {
                itemResponses.add(new RecipeItemResponse(
                        r.getId(),
                        r.getIngredient().getId(),
                        r.getIngredient().getCode(),
                        r.getIngredient().getName(),
                        r.getUnit().getId(),
                        r.getUnit().getCode(),
                        r.getUnit().getName(),
                        r.getIngredient().getUnit().getId(),
                        r.getIngredient().getUnit().getCode(),
                        r.getIngredient().getUnit().getName(),
                        r.getQuantity(),
                        r.getConversionFactor(),
                        r.getBaseQuantity(),
                        avgCost,
                        currentStock,
                        lineCost,
                        r.getNote()
                ));
            }
        }

        BigDecimal sellingPrice = product.getSellingPrice().setScale(2, RoundingMode.HALF_UP);
        BigDecimal unitCostScaled = totalUnitCost.setScale(2, RoundingMode.HALF_UP);
        BigDecimal grossProfit = sellingPrice.subtract(unitCostScaled).setScale(2, RoundingMode.HALF_UP);
        BigDecimal marginPercent = sellingPrice.compareTo(BigDecimal.ZERO) > 0
                ? grossProfit.multiply(new BigDecimal("100")).divide(sellingPrice, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        return new ProductRecipeSummaryResponse(
                product.getId(),
                product.getSku(),
                product.getName(),
                product.getCategory() != null ? product.getCategory().getName() : null,
                product.getUnit().getName(),
                product.getImageUrl(),
                sellingPrice,
                product.getStatus().name(),
                recipes.size(),
                unitCostScaled,
                grossProfit,
                marginPercent,
                includeItems ? itemResponses : null
        );
    }
}
