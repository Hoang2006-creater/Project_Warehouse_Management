package com.soquay.modules.category.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.modules.category.dto.request.CategoryStatusUpdateRequest;
import com.soquay.modules.category.dto.request.CategoryUpsertRequest;
import com.soquay.modules.category.dto.response.CategoryResponse;
import com.soquay.modules.category.entity.Category;
import com.soquay.modules.category.enums.CategoryStatus;
import com.soquay.modules.category.mapper.CategoryMapper;
import com.soquay.modules.category.repository.CategoryRepository;
import com.soquay.modules.product.repository.ProductRepository;
import com.soquay.modules.store.entity.Store;
import com.soquay.modules.store.service.StoreService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final StoreService storeService;
    private final CategoryMapper categoryMapper;

    @Transactional(readOnly = true)
    public List<CategoryResponse> listCategories(Long ownerId, String keyword, CategoryStatus status) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        String cleanKeyword = (keyword != null && !keyword.isBlank()) ? keyword.trim() : null;
        List<Category> categories = categoryRepository.searchActiveByStore(store.getId(), status, cleanKeyword);

        // Single grouped query avoids N+1 count queries
        Map<Long, Long> productCounts = new HashMap<>();
        for (Object[] row : productRepository.countNonDeletedGroupedByCategory(store.getId())) {
            productCounts.put((Long) row[0], (Long) row[1]);
        }

        return categories.stream()
                .map(c -> categoryMapper.toResponse(c, productCounts.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse getCategory(Long ownerId, Long categoryId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Category category = requireOwnedCategory(categoryId, store.getId());
        long count = productRepository.countByStoreIdAndCategoryIdAndDeletedAtIsNull(store.getId(), category.getId());
        return categoryMapper.toResponse(category, count);
    }

    @Transactional
    public CategoryResponse createCategory(Long ownerId, CategoryUpsertRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        String cleanName = request.name().trim();
        String normalized = cleanName.toLowerCase(Locale.ROOT);

        if (categoryRepository.existsByStoreIdAndNormalizedNameAndDeletedAtIsNull(store.getId(), normalized)) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.CATEGORY_ALREADY_EXISTS,
                    "Tên danh mục đã tồn tại trong cửa hàng",
                    Map.of("name", "Tên danh mục đã tồn tại trong cửa hàng"));
        }

        Category category = Category.builder()
                .store(store)
                .name(cleanName)
                .normalizedName(normalized)
                .description(trimToNull(request.description()))
                .imageUrl(trimToNull(request.imageUrl()))
                .sortOrder(request.sortOrder() != null ? request.sortOrder() : 0)
                .status(request.status() != null ? request.status() : CategoryStatus.ACTIVE)
                .activeMarker(1)
                .build();

        Category saved = categoryRepository.saveAndFlush(category);
        return categoryMapper.toResponse(saved, 0L);
    }

    @Transactional
    public CategoryResponse updateCategory(Long ownerId, Long categoryId, CategoryUpsertRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Category category = requireOwnedCategory(categoryId, store.getId());

        String cleanName = request.name().trim();
        String normalized = cleanName.toLowerCase(Locale.ROOT);
        if (categoryRepository.existsByStoreIdAndNormalizedNameAndDeletedAtIsNullAndIdNot(
                store.getId(), normalized, category.getId())) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.CATEGORY_ALREADY_EXISTS,
                    "Tên danh mục đã tồn tại trong cửa hàng",
                    Map.of("name", "Tên danh mục đã tồn tại trong cửa hàng"));
        }

        category.setName(cleanName);
        category.setNormalizedName(normalized);
        category.setDescription(trimToNull(request.description()));
        category.setImageUrl(trimToNull(request.imageUrl()));
        if (request.sortOrder() != null) {
            category.setSortOrder(request.sortOrder());
        }
        if (request.status() != null) {
            category.setStatus(request.status());
        }

        Category saved = categoryRepository.saveAndFlush(category);
        long count = productRepository.countByStoreIdAndCategoryIdAndDeletedAtIsNull(store.getId(), saved.getId());
        return categoryMapper.toResponse(saved, count);
    }

    @Transactional
    public CategoryResponse updateStatus(Long ownerId, Long categoryId, CategoryStatusUpdateRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Category category = requireOwnedCategory(categoryId, store.getId());
        category.setStatus(request.status());
        Category saved = categoryRepository.saveAndFlush(category);
        long count = productRepository.countByStoreIdAndCategoryIdAndDeletedAtIsNull(store.getId(), saved.getId());
        return categoryMapper.toResponse(saved, count);
    }

    @Transactional
    public void deleteCategory(Long ownerId, Long categoryId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Category category = requireOwnedCategory(categoryId, store.getId());

        long activeProductCount = productRepository.countByStoreIdAndCategoryIdAndDeletedAtIsNull(store.getId(), category.getId());
        if (activeProductCount > 0) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.CATEGORY_IN_USE,
                    "Không thể xóa danh mục đang có " + activeProductCount
                            + " sản phẩm. Vui lòng chuyển sản phẩm sang danh mục khác hoặc xóa sản phẩm trước.");
        }

        category.softDelete(Instant.now());
        categoryRepository.saveAndFlush(category);
    }

    private Category requireOwnedCategory(Long categoryId, Long storeId) {
        Category category = categoryRepository.findByIdAndDeletedAtIsNull(categoryId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.CATEGORY_NOT_FOUND,
                        "Không tìm thấy danh mục sản phẩm"));
        if (!category.getStore().getId().equals(storeId)) {
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.FORBIDDEN,
                    "Bạn không có quyền truy cập danh mục của cửa hàng khác");
        }
        return category;
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
