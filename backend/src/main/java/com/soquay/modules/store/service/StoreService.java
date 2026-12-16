package com.soquay.modules.store.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.modules.businesstype.entity.BusinessType;
import com.soquay.modules.businesstype.service.BusinessTypeService;
import com.soquay.modules.category.entity.Category;
import com.soquay.modules.category.enums.CategoryStatus;
import com.soquay.modules.category.repository.CategoryRepository;
import com.soquay.modules.product.repository.ProductRepository;
import com.soquay.modules.store.dto.request.OnboardingBusinessTypeRequest;
import com.soquay.modules.store.dto.request.OnboardingCategoriesRequest;
import com.soquay.modules.store.dto.request.StoreUpsertRequest;
import com.soquay.modules.store.dto.response.OnboardingStatusResponse;
import com.soquay.modules.store.dto.response.StoreResponse;
import com.soquay.modules.store.entity.Store;
import com.soquay.modules.store.enums.OnboardingStep;
import com.soquay.modules.store.enums.StoreStatus;
import com.soquay.modules.store.mapper.StoreMapper;
import com.soquay.modules.store.repository.StoreRepository;
import com.soquay.modules.user.entity.User;
import com.soquay.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class StoreService {

    private static final Pattern PHONE_PATTERN = Pattern.compile("^(0|\\+84)[0-9]{9,10}$");

    private final StoreRepository storeRepository;
    private final UserRepository userRepository;
    private final BusinessTypeService businessTypeService;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final StoreMapper storeMapper;

    /**
     * Creates the owner's primary store or updates it idempotently if already created,
     * preventing duplicate stores from double-submits or repeated onboarding requests.
     */
    @Transactional
    public StoreResponse upsertPrimaryStore(Long ownerId, StoreUpsertRequest request) {
        String name = normalizeRequiredText(request.name(), "name", "Vui lòng nhập tên cửa hàng");
        String phone = normalizePhone(request.phone());
        if (phone != null && !PHONE_PATTERN.matcher(phone).matches()) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Dữ liệu không hợp lệ",
                    Map.of("phone", "Số điện thoại cửa hàng không đúng định dạng (VD: 0987654321)"));
        }

        String email = normalizeOptionalEmail(request.email());
        BusinessType businessType = (request.businessTypeId() != null)
                ? businessTypeService.findEntityById(request.businessTypeId())
                : null;

        Optional<Store> existingOpt = storeRepository.findFirstByOwnerIdAndStatusWithBusinessType(ownerId, StoreStatus.ACTIVE);
        Store store;
        if (existingOpt.isPresent()) {
            store = existingOpt.get();
            store.setName(name);
            store.setDescription(trimToNull(request.description()));
            store.setPhone(phone);
            store.setEmail(email);
            store.setAddress(trimToNull(request.address()));
            store.setLogoUrl(trimToNull(request.logoUrl()));
            if (businessType != null) {
                store.setBusinessType(businessType);
            }
            if (!store.isOnboardingCompleted() && store.getOnboardingStep() == OnboardingStep.STORE_INFO) {
                store.setOnboardingStep(OnboardingStep.BUSINESS_TYPE);
            }
        } else {
            User owner = userRepository.findById(ownerId)
                    .orElseThrow(() -> new AppException(
                            HttpStatus.UNAUTHORIZED,
                            ErrorCode.UNAUTHORIZED,
                            "Không tìm thấy thông tin tài khoản"));

            store = Store.builder()
                    .owner(owner)
                    .businessType(businessType)
                    .name(name)
                    .description(trimToNull(request.description()))
                    .phone(phone)
                    .email(email)
                    .address(trimToNull(request.address()))
                    .logoUrl(trimToNull(request.logoUrl()))
                    .currency("VND")
                    .timezone("Asia/Ho_Chi_Minh")
                    .onboardingStep(businessType != null ? OnboardingStep.CATEGORIES : OnboardingStep.BUSINESS_TYPE)
                    .onboardingCompleted(false)
                    .status(StoreStatus.ACTIVE)
                    .build();
        }

        Store saved = storeRepository.saveAndFlush(store);
        log.info("Upserted primary storeId={} for ownerId={}", saved.getId(), ownerId);
        return storeMapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public StoreResponse getMyStore(Long ownerId) {
        Store store = requireActiveStoreEntity(ownerId);
        return storeMapper.toResponse(store);
    }

    @Transactional(readOnly = true)
    public StoreResponse getStoreById(Long ownerId, Long storeId) {
        Store store = storeRepository.findByIdWithBusinessType(storeId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.STORE_NOT_FOUND,
                        "Không tìm thấy cửa hàng"));
        assertStoreOwnership(store, ownerId);
        return storeMapper.toResponse(store);
    }

    @Transactional
    public StoreResponse updateStore(Long ownerId, Long storeId, StoreUpsertRequest request) {
        Store store = storeRepository.findByIdWithBusinessType(storeId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.STORE_NOT_FOUND,
                        "Không tìm thấy cửa hàng"));
        assertStoreOwnership(store, ownerId);

        String name = normalizeRequiredText(request.name(), "name", "Vui lòng nhập tên cửa hàng");
        String phone = normalizePhone(request.phone());
        if (phone != null && !PHONE_PATTERN.matcher(phone).matches()) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Dữ liệu không hợp lệ",
                    Map.of("phone", "Số điện thoại cửa hàng không đúng định dạng (VD: 0987654321)"));
        }

        store.setName(name);
        store.setDescription(trimToNull(request.description()));
        store.setPhone(phone);
        store.setEmail(normalizeOptionalEmail(request.email()));
        store.setAddress(trimToNull(request.address()));
        store.setLogoUrl(trimToNull(request.logoUrl()));

        if (request.businessTypeId() != null) {
            // Changing business type preserves all existing categories and products
            BusinessType bt = businessTypeService.findEntityById(request.businessTypeId());
            store.setBusinessType(bt);
        }

        Store saved = storeRepository.saveAndFlush(store);
        return storeMapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public OnboardingStatusResponse getOnboardingStatus(Long ownerId) {
        Optional<Store> storeOpt = storeRepository.findFirstByOwnerIdAndStatusWithBusinessType(ownerId, StoreStatus.ACTIVE);
        if (storeOpt.isEmpty()) {
            return new OnboardingStatusResponse(false, false, OnboardingStep.STORE_INFO.name(), null, 0L, 0L);
        }
        Store store = storeOpt.get();
        long categoryCount = categoryRepository.countByStoreIdAndDeletedAtIsNull(store.getId());
        long productCount = productRepository.countByStoreIdAndDeletedAtIsNull(store.getId());
        return new OnboardingStatusResponse(
                true,
                store.isOnboardingCompleted(),
                store.getOnboardingStep().name(),
                storeMapper.toResponse(store),
                categoryCount,
                productCount
        );
    }

    @Transactional
    public OnboardingStatusResponse updateOnboardingStore(Long ownerId, StoreUpsertRequest request) {
        upsertPrimaryStore(ownerId, request);
        return getOnboardingStatus(ownerId);
    }

    @Transactional
    public OnboardingStatusResponse updateOnboardingBusinessType(Long ownerId, OnboardingBusinessTypeRequest request) {
        Store store = requireActiveStoreEntity(ownerId);
        BusinessType businessType = businessTypeService.findEntityById(request.businessTypeId());
        store.setBusinessType(businessType);
        if (!store.isOnboardingCompleted()) {
            store.setOnboardingStep(OnboardingStep.CATEGORIES);
        }
        storeRepository.saveAndFlush(store);
        return getOnboardingStatus(ownerId);
    }

    @Transactional
    public OnboardingStatusResponse saveOnboardingCategories(Long ownerId, OnboardingCategoriesRequest request) {
        Store store = requireActiveStoreEntity(ownerId);
        List<OnboardingCategoriesRequest.CategoryItem> items = (request != null && request.categories() != null)
                ? request.categories()
                : List.of();

        Set<String> seenNormalized = new HashSet<>();
        int index = 0;
        for (OnboardingCategoriesRequest.CategoryItem item : items) {
            if (item == null || item.name() == null || item.name().isBlank()) {
                continue;
            }
            String cleanName = item.name().trim();
            String normalized = cleanName.toLowerCase(Locale.ROOT);
            if (!seenNormalized.add(normalized)) {
                continue;
            }
            if (categoryRepository.existsByStoreIdAndNormalizedNameAndDeletedAtIsNull(store.getId(), normalized)) {
                continue;
            }

            Category category = Category.builder()
                    .store(store)
                    .name(cleanName)
                    .normalizedName(normalized)
                    .description(trimToNull(item.description()))
                    .sortOrder(item.sortOrder() != null ? item.sortOrder() : ++index)
                    .status(CategoryStatus.ACTIVE)
                    .activeMarker(1)
                    .build();
            categoryRepository.save(category);
        }
        categoryRepository.flush();
        return getOnboardingStatus(ownerId);
    }

    @Transactional
    public OnboardingStatusResponse completeOnboarding(Long ownerId) {
        Store store = requireActiveStoreEntity(ownerId);
        if (store.getBusinessType() == null) {
            throw new AppException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Vui lòng chọn loại hình kinh doanh trước khi hoàn tất thiết lập",
                    Map.of("businessTypeId", "Vui lòng chọn loại hình kinh doanh"));
        }
        store.setOnboardingCompleted(true);
        store.setOnboardingStep(OnboardingStep.COMPLETED);
        storeRepository.saveAndFlush(store);
        log.info("Completed onboarding for storeId={} ownerId={}", store.getId(), ownerId);
        return getOnboardingStatus(ownerId);
    }

    @Transactional(readOnly = true)
    public Store requireActiveStoreEntity(Long ownerId) {
        return storeRepository.findFirstByOwnerIdAndStatusWithBusinessType(ownerId, StoreStatus.ACTIVE)
                .orElseThrow(() -> new AppException(
                        HttpStatus.BAD_REQUEST,
                        ErrorCode.STORE_REQUIRED,
                        "Bạn chưa thiết lập cửa hàng. Vui lòng hoàn tất bước tạo cửa hàng trước."));
    }

    public void assertStoreOwnership(Store store, Long ownerId) {
        if (store == null || store.getOwner() == null || !store.getOwner().getId().equals(ownerId)) {
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.FORBIDDEN,
                    "Bạn không có quyền truy cập dữ liệu của cửa hàng này");
        }
    }

    private String normalizeRequiredText(String value, String field, String errorMessage) {
        if (value == null || value.trim().isEmpty()) {
            throw new AppException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, "Dữ liệu không hợp lệ", Map.of(field, errorMessage));
        }
        return value.trim();
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String normalizeOptionalEmail(String email) {
        String trimmed = trimToNull(email);
        return trimmed == null ? null : trimmed.toLowerCase(Locale.ROOT);
    }

    private String normalizePhone(String phone) {
        if (phone == null) return null;
        String cleaned = phone.replaceAll("[\\s\\-.]", "").trim();
        return cleaned.isEmpty() ? null : cleaned;
    }
}
