package com.soquay.modules.inventory.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.modules.ingredient.entity.Ingredient;
import com.soquay.modules.ingredient.repository.IngredientRepository;
import com.soquay.modules.inventory.dto.request.UnitConversionRequest;
import com.soquay.modules.inventory.dto.response.UnitConversionResponse;
import com.soquay.modules.inventory.entity.UnitConversion;
import com.soquay.modules.inventory.enums.InventoryItemType;
import com.soquay.modules.inventory.repository.UnitConversionRepository;
import com.soquay.modules.product.entity.Product;
import com.soquay.modules.product.enums.ProductType;
import com.soquay.modules.product.repository.ProductRepository;
import com.soquay.modules.store.entity.Store;
import com.soquay.modules.store.service.StoreService;
import com.soquay.modules.unit.entity.Unit;
import com.soquay.modules.unit.enums.UnitType;
import com.soquay.modules.unit.service.UnitService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * Converts quantities and unit prices between:
 * 1) Explicit per-item packaging conversions stored in unit_conversions (e.g., 1 Hộp = 1000 ml, 1 Thùng = 24 Chai).
 * 2) Standard compatible measurement units (WEIGHT: KG/LANG/GRAM; VOLUME: LIT/MILILIT).
 * Rejects unconfigured packaging conversions and incompatible unit types.
 */
@Service
public class UnitConversionService {

    private static final int QTY_SCALE = 6;
    private static final int COST_SCALE = 8;

    private static final Map<String, BigDecimal> WEIGHT_TO_GRAM = Map.of(
            "GRAM", BigDecimal.ONE,
            "LANG", new BigDecimal("100"),
            "KILOGRAM", new BigDecimal("1000")
    );

    private static final Map<String, BigDecimal> VOLUME_TO_ML = Map.of(
            "MILILIT", BigDecimal.ONE,
            "LIT", new BigDecimal("1000")
    );

    private final UnitConversionRepository unitConversionRepository;
    private final StoreService storeService;
    private final UnitService unitService;
    private final IngredientRepository ingredientRepository;
    private final ProductRepository productRepository;

    /** No-arg constructor preserved for pure unit tests without Spring context. */
    public UnitConversionService() {
        this(null, null, null, null, null);
    }

    @Autowired
    public UnitConversionService(
            UnitConversionRepository unitConversionRepository,
            StoreService storeService,
            UnitService unitService,
            IngredientRepository ingredientRepository,
            ProductRepository productRepository
    ) {
        this.unitConversionRepository = unitConversionRepository;
        this.storeService = storeService;
        this.unitService = unitService;
        this.ingredientRepository = ingredientRepository;
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<UnitConversionResponse> listStoreConversions(Long ownerId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        return unitConversionRepository.findAllByStoreIdWithUnits(store.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(rollbackFor = Exception.class)
    public UnitConversionResponse upsertConversion(Long ownerId, UnitConversionRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        boolean hasProduct = request.productId() != null;
        boolean hasIngredient = request.ingredientId() != null;
        if (hasProduct == hasIngredient) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Vui lòng chọn đúng một nguyên liệu hoặc sản phẩm bán trực tiếp để cấu hình quy đổi");
        }
        if (request.conversionFactor() == null || request.conversionFactor().compareTo(BigDecimal.ZERO) <= 0) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Hệ số quy đổi phải lớn hơn 0");
        }

        Unit fromUnit = unitService.findEntityById(request.fromUnitId());
        Ingredient ingredient = null;
        Product product = null;
        Unit baseUnit;

        if (hasIngredient) {
            ingredient = ingredientRepository.findByIdAndDeletedAtIsNullWithUnit(request.ingredientId())
                    .orElseThrow(() -> new AppException(
                            HttpStatus.NOT_FOUND, ErrorCode.INGREDIENT_NOT_FOUND, "Không tìm thấy nguyên liệu"));
            if (!ingredient.getStore().getId().equals(store.getId())) {
                throw new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền cấu hình quy đổi cho cửa hàng khác");
            }
            baseUnit = ingredient.getUnit();
        } else {
            product = productRepository.findByIdAndDeletedAtIsNullWithRelations(request.productId())
                    .orElseThrow(() -> new AppException(
                            HttpStatus.NOT_FOUND, ErrorCode.PRODUCT_NOT_FOUND, "Không tìm thấy sản phẩm"));
            if (!product.getStore().getId().equals(store.getId())) {
                throw new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền cấu hình quy đổi cho cửa hàng khác");
            }
            if (product.getProductType() != ProductType.DIRECT_SALE) {
                throw new AppException(
                        HttpStatus.BAD_REQUEST,
                        ErrorCode.PRODUCT_NOT_DIRECT_SALE,
                        "Chỉ sản phẩm bán trực tiếp mới hỗ trợ cấu hình quy đổi nhập kho");
            }
            baseUnit = product.getUnit();
        }

        if (fromUnit.getId().equals(baseUnit.getId())) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Đơn vị nhập phải khác đơn vị lưu kho gốc");
        }

        Optional<UnitConversion> existing = hasIngredient
                ? unitConversionRepository.findByIngredientConversion(store.getId(), ingredient.getId(), fromUnit.getId(), baseUnit.getId())
                : unitConversionRepository.findByProductConversion(store.getId(), product.getId(), fromUnit.getId(), baseUnit.getId());

        final Ingredient resolvedIngredient = ingredient;
        final Product resolvedProduct = product;
        final Unit resolvedBaseUnit = baseUnit;
        BigDecimal factor = request.conversionFactor().setScale(QTY_SCALE, RoundingMode.HALF_UP);
        UnitConversion entity = existing.orElseGet(() -> UnitConversion.builder()
                .store(store)
                .ingredient(resolvedIngredient)
                .product(resolvedProduct)
                .fromUnit(fromUnit)
                .toUnit(resolvedBaseUnit)
                .build());
        entity.setConversionFactor(factor);

        UnitConversion saved = unitConversionRepository.saveAndFlush(entity);
        return toResponse(saved);
    }

    @Transactional(rollbackFor = Exception.class)
    public void deleteConversion(Long ownerId, Long conversionId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        UnitConversion existing = unitConversionRepository.findById(conversionId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy cấu hình quy đổi đơn vị"));
        if (!existing.getStore().getId().equals(store.getId())) {
            throw new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền xóa quy đổi của cửa hàng khác");
        }
        unitConversionRepository.delete(existing);
    }

    public ConversionResult convertToBaseUnit(
            Unit inputUnit,
            Unit baseUnit,
            BigDecimal inputQuantity,
            BigDecimal inputUnitPrice
    ) {
        return convertToBaseUnit(null, null, null, inputUnit, baseUnit, inputQuantity, inputUnitPrice);
    }

    public ConversionResult convertToBaseUnit(
            Long storeId,
            Long productId,
            Long ingredientId,
            Unit inputUnit,
            Unit baseUnit,
            BigDecimal inputQuantity,
            BigDecimal inputUnitPrice
    ) {
        if (inputUnit == null || baseUnit == null) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.UNIT_CONVERSION_NOT_SUPPORTED,
                    "Thiếu thông tin đơn vị tính để quy đổi");
        }
        if (inputQuantity == null || inputQuantity.compareTo(BigDecimal.ZERO) <= 0) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Số lượng nhập phải lớn hơn 0");
        }
        if (inputUnitPrice == null || inputUnitPrice.compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Đơn giá nhập không được âm");
        }

        BigDecimal factor = resolveFactor(storeId, productId, ingredientId, inputUnit, baseUnit);
        BigDecimal normalizedInputQty = inputQuantity.setScale(QTY_SCALE, RoundingMode.HALF_UP);
        BigDecimal normalizedInputPrice = inputUnitPrice.setScale(COST_SCALE, RoundingMode.HALF_UP);

        BigDecimal baseQuantity = normalizedInputQty.multiply(factor).setScale(QTY_SCALE, RoundingMode.HALF_UP);
        BigDecimal baseUnitPrice = normalizedInputPrice.divide(factor, COST_SCALE, RoundingMode.HALF_UP);
        BigDecimal totalPrice = normalizedInputQty.multiply(normalizedInputPrice).setScale(2, RoundingMode.HALF_UP);

        return new ConversionResult(
                factor,
                normalizedInputQty,
                baseQuantity,
                normalizedInputPrice,
                baseUnitPrice,
                totalPrice
        );
    }

    public BigDecimal resolveFactor(Unit fromUnit, Unit toUnit) {
        return resolveFactor(null, null, null, fromUnit, toUnit);
    }

    public BigDecimal resolveFactor(
            Long storeId,
            Long productId,
            Long ingredientId,
            Unit fromUnit,
            Unit toUnit
    ) {
        String fromCode = fromUnit.getCode().trim().toUpperCase(Locale.ROOT);
        String toCode = toUnit.getCode().trim().toUpperCase(Locale.ROOT);

        if (fromCode.equals(toCode)) {
            return BigDecimal.ONE.setScale(QTY_SCALE, RoundingMode.HALF_UP);
        }

        // 1. Check explicit per-item conversion table (e.g. 1 Hộp = 1000 ml, 1 Thùng = 24 Chai)
        if (unitConversionRepository != null && storeId != null && fromUnit.getId() != null && toUnit.getId() != null) {
            Optional<UnitConversion> custom = Optional.empty();
            if (ingredientId != null) {
                custom = unitConversionRepository.findByIngredientConversion(storeId, ingredientId, fromUnit.getId(), toUnit.getId());
            } else if (productId != null) {
                custom = unitConversionRepository.findByProductConversion(storeId, productId, fromUnit.getId(), toUnit.getId());
            }
            if (custom.isPresent()) {
                BigDecimal factor = custom.get().getConversionFactor();
                if (factor == null || factor.compareTo(BigDecimal.ZERO) <= 0) {
                    throw unsupportedConversion(fromUnit, toUnit);
                }
                return factor.setScale(QTY_SCALE, RoundingMode.HALF_UP);
            }
        }

        // 2. Fallback to standard compatible metric conversions (WEIGHT / VOLUME)
        if (fromUnit.getUnitType() != toUnit.getUnitType()) {
            throw unsupportedConversion(fromUnit, toUnit);
        }

        if (fromUnit.getUnitType() == UnitType.WEIGHT
                && WEIGHT_TO_GRAM.containsKey(fromCode)
                && WEIGHT_TO_GRAM.containsKey(toCode)) {
            return WEIGHT_TO_GRAM.get(fromCode)
                    .divide(WEIGHT_TO_GRAM.get(toCode), QTY_SCALE, RoundingMode.HALF_UP);
        }

        if (fromUnit.getUnitType() == UnitType.VOLUME
                && VOLUME_TO_ML.containsKey(fromCode)
                && VOLUME_TO_ML.containsKey(toCode)) {
            return VOLUME_TO_ML.get(fromCode)
                    .divide(VOLUME_TO_ML.get(toCode), QTY_SCALE, RoundingMode.HALF_UP);
        }

        throw unsupportedConversion(fromUnit, toUnit);
    }

    private UnitConversionResponse toResponse(UnitConversion uc) {
        boolean isIngredient = uc.getIngredient() != null;
        return new UnitConversionResponse(
                uc.getId(),
                isIngredient ? InventoryItemType.INGREDIENT.name() : InventoryItemType.PRODUCT.name(),
                uc.getProduct() != null ? uc.getProduct().getId() : null,
                uc.getIngredient() != null ? uc.getIngredient().getId() : null,
                uc.getFromUnit().getId(),
                uc.getFromUnit().getCode(),
                uc.getFromUnit().getName(),
                uc.getToUnit().getId(),
                uc.getToUnit().getCode(),
                uc.getToUnit().getName(),
                uc.getConversionFactor()
        );
    }

    private AppException unsupportedConversion(Unit fromUnit, Unit toUnit) {
        return new AppException(
                HttpStatus.BAD_REQUEST,
                ErrorCode.UNIT_CONVERSION_NOT_SUPPORTED,
                String.format(
                        "Không hỗ trợ quy đổi từ đơn vị '%s' sang đơn vị gốc '%s'. Vui lòng chọn đơn vị tương thích hoặc cấu hình quy đổi riêng cho mặt hàng.",
                        fromUnit.getName(),
                        toUnit.getName()
                )
        );
    }

    public record ConversionResult(
            BigDecimal conversionFactor,
            BigDecimal inputQuantity,
            BigDecimal baseQuantity,
            BigDecimal inputUnitPrice,
            BigDecimal baseUnitPrice,
            BigDecimal totalPrice
    ) {
    }
}
