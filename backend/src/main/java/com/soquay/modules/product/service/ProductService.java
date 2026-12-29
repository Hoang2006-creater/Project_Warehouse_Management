package com.soquay.modules.product.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.dto.PageResponse;
import com.soquay.common.exception.AppException;
import com.soquay.modules.category.entity.Category;
import com.soquay.modules.category.repository.CategoryRepository;
import com.soquay.modules.product.dto.request.ProductPriceUpdateRequest;
import com.soquay.modules.product.dto.request.ProductStatusUpdateRequest;
import com.soquay.modules.product.dto.request.ProductUpsertRequest;
import com.soquay.modules.product.dto.response.ProductListResponse;
import com.soquay.modules.product.dto.response.ProductResponse;
import com.soquay.modules.product.entity.Product;
import com.soquay.modules.product.enums.ProductStatus;
import com.soquay.modules.product.mapper.ProductMapper;
import com.soquay.modules.product.repository.ProductRepository;
import com.soquay.modules.store.entity.Store;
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
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ProductService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "createdAt", "updatedAt", "name", "sku", "sellingPrice", "status"
    );

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final StoreService storeService;
    private final UnitService unitService;
    private final SkuGenerator skuGenerator;
    private final ProductMapper productMapper;

    @Transactional(readOnly = true)
    public ProductListResponse listProducts(
            Long ownerId,
            String keyword,
            Long categoryId,
            ProductStatus status,
            BigDecimal minPrice,
            BigDecimal maxPrice,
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

        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("store").get("id"), store.getId()));
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("sku")), pattern)
                ));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("sellingPrice"), minPrice));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("sellingPrice"), maxPrice));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<ProductResponse> resultPage = productRepository.findAll(spec, pageable)
                .map(productMapper::toResponse);

        long totalCount = productRepository.countByStoreIdAndDeletedAtIsNull(store.getId());
        long activeCount = productRepository.countByStoreIdAndStatusAndDeletedAtIsNull(store.getId(), ProductStatus.ACTIVE);
        long inactiveCount = totalCount - activeCount;

        return new ProductListResponse(
                PageResponse.from(resultPage),
                totalCount,
                activeCount,
                inactiveCount
        );
    }

    @Transactional(readOnly = true)
    public ProductResponse getProduct(Long ownerId, Long productId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Product product = requireOwnedProduct(productId, store.getId());
        return productMapper.toResponse(product);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> findActiveProductsByPrice(Long ownerId, BigDecimal amount, Long excludeProductId) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Số tiền tìm kiếm không được âm",
                    Map.of("amount", "Số tiền tìm kiếm phải lớn hơn hoặc bằng 0"));
        }
        Store store = storeService.requireActiveStoreEntity(ownerId);
        BigDecimal normalizedAmount = amount.setScale(2, RoundingMode.HALF_UP);
        return productRepository
                .findByStoreAndExactPrice(store.getId(), ProductStatus.ACTIVE, normalizedAmount, excludeProductId)
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }

    @Transactional
    public ProductResponse createProduct(Long ownerId, ProductUpsertRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Category category = resolveOwnedCategoryOrNull(request.categoryId(), store.getId());
        Unit unit = unitService.findEntityById(request.unitId());
        String sku = resolveAndValidateSku(store.getId(), request.sku(), request.name(), null);

        Product product = Product.builder()
                .store(store)
                .category(category)
                .unit(unit)
                .sku(sku)
                .name(request.name().trim())
                .description(trimToNull(request.description()))
                .imageUrl(trimToNull(request.imageUrl()))
                .sellingPrice(request.sellingPrice().setScale(2, RoundingMode.HALF_UP))
                .minimumStock(request.minimumStock() != null
                        ? request.minimumStock().setScale(6, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO.setScale(6, RoundingMode.HALF_UP))
                .productType(request.productType())
                .status(request.status() != null ? request.status() : ProductStatus.ACTIVE)
                .activeMarker(1)
                .build();

        Product saved = productRepository.saveAndFlush(product);
        return productMapper.toResponse(saved);
    }

    @Transactional
    public ProductResponse updateProduct(Long ownerId, Long productId, ProductUpsertRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Product product = requireOwnedProduct(productId, store.getId());
        Category category = resolveOwnedCategoryOrNull(request.categoryId(), store.getId());
        Unit unit = unitService.findEntityById(request.unitId());
        String sku = resolveAndValidateSku(store.getId(), request.sku(), request.name(), product.getId());

        product.setCategory(category);
        product.setUnit(unit);
        product.setSku(sku);
        product.setName(request.name().trim());
        product.setDescription(trimToNull(request.description()));
        product.setImageUrl(trimToNull(request.imageUrl()));
        product.setSellingPrice(request.sellingPrice().setScale(2, RoundingMode.HALF_UP));
        if (request.minimumStock() != null) {
            product.setMinimumStock(request.minimumStock().setScale(6, RoundingMode.HALF_UP));
        }
        product.setProductType(request.productType());
        if (request.status() != null) {
            product.setStatus(request.status());
        }

        Product saved = productRepository.saveAndFlush(product);
        return productMapper.toResponse(saved);
    }

    @Transactional
    public ProductResponse updatePrice(Long ownerId, Long productId, ProductPriceUpdateRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Product product = requireOwnedProduct(productId, store.getId());
        product.setSellingPrice(request.sellingPrice().setScale(2, RoundingMode.HALF_UP));
        Product saved = productRepository.saveAndFlush(product);
        return productMapper.toResponse(saved);
    }

    @Transactional
    public ProductResponse updateStatus(Long ownerId, Long productId, ProductStatusUpdateRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Product product = requireOwnedProduct(productId, store.getId());
        product.setStatus(request.status());
        Product saved = productRepository.saveAndFlush(product);
        return productMapper.toResponse(saved);
    }

    @Transactional
    public void deleteProduct(Long ownerId, Long productId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Product product = requireOwnedProduct(productId, store.getId());
        product.softDelete(Instant.now());
        productRepository.saveAndFlush(product);
    }

    private Product requireOwnedProduct(Long productId, Long storeId) {
        Product product = productRepository.findByIdAndDeletedAtIsNullWithRelations(productId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.PRODUCT_NOT_FOUND,
                        "Không tìm thấy sản phẩm"));
        if (!product.getStore().getId().equals(storeId)) {
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.FORBIDDEN,
                    "Bạn không có quyền truy cập sản phẩm của cửa hàng khác");
        }
        return product;
    }

    private Category resolveOwnedCategoryOrNull(Long categoryId, Long storeId) {
        if (categoryId == null) {
            return null;
        }
        Category category = categoryRepository.findByIdAndDeletedAtIsNull(categoryId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.CATEGORY_NOT_FOUND,
                        "Không tìm thấy danh mục sản phẩm"));
        if (!category.getStore().getId().equals(storeId)) {
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.FORBIDDEN,
                    "Không được phép sử dụng danh mục thuộc cửa hàng khác");
        }
        return category;
    }

    private String resolveAndValidateSku(Long storeId, String requestedSku, String productName, Long excludeId) {
        if (requestedSku != null && !requestedSku.isBlank()) {
            String normalizedSku = requestedSku.trim().toUpperCase(Locale.ROOT);
            boolean exists = (excludeId == null)
                    ? productRepository.existsByStoreIdAndSkuAndDeletedAtIsNull(storeId, normalizedSku)
                    : productRepository.existsByStoreIdAndSkuAndDeletedAtIsNullAndIdNot(storeId, normalizedSku, excludeId);
            if (exists) {
                throw new AppException(
                        HttpStatus.CONFLICT,
                        ErrorCode.PRODUCT_SKU_ALREADY_EXISTS,
                        "Mã SKU đã tồn tại trong cửa hàng",
                        Map.of("sku", "Mã SKU đã tồn tại trong cửa hàng"));
            }
            return normalizedSku;
        }

        for (int attempt = 0; attempt < 10; attempt++) {
            String candidate = skuGenerator.generate(productName);
            if (!productRepository.existsByStoreIdAndSkuAndDeletedAtIsNull(storeId, candidate)) {
                return candidate;
            }
        }
        throw new AppException(
                HttpStatus.INTERNAL_SERVER_ERROR,
                ErrorCode.INTERNAL_SERVER_ERROR,
                "Không thể tạo mã SKU tự động, vui lòng thử lại");
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
