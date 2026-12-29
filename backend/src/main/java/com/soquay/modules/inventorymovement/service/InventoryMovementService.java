package com.soquay.modules.inventorymovement.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.dto.PageResponse;
import com.soquay.common.exception.AppException;
import com.soquay.modules.ingredient.entity.Ingredient;
import com.soquay.modules.inventory.entity.Inventory;
import com.soquay.modules.inventory.enums.InventoryItemType;
import com.soquay.modules.inventory.repository.InventoryRepository;
import com.soquay.modules.inventorymovement.dto.response.InventoryMovementResponse;
import com.soquay.modules.inventorymovement.entity.InventoryMovement;
import com.soquay.modules.inventorymovement.enums.MovementType;
import com.soquay.modules.inventorymovement.repository.InventoryMovementRepository;
import com.soquay.modules.product.entity.Product;
import com.soquay.modules.store.entity.Store;
import com.soquay.modules.store.service.StoreService;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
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

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InventoryMovementService {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final InventoryMovementRepository movementRepository;
    private final InventoryRepository inventoryRepository;
    private final StoreService storeService;

    public PageResponse<InventoryMovementResponse> listMovements(
            Long ownerId,
            Long inventoryId,
            String keyword,
            InventoryItemType itemType,
            MovementType movementType,
            LocalDate fromDate,
            LocalDate toDate,
            int page,
            int size
    ) {
        Store store = storeService.requireActiveStoreEntity(ownerId);

        if (inventoryId != null) {
            Inventory inv = inventoryRepository.findById(inventoryId)
                    .orElseThrow(() -> new AppException(
                            HttpStatus.NOT_FOUND,
                            ErrorCode.INVENTORY_NOT_FOUND,
                            "Không tìm thấy bản ghi tồn kho"));
            if (!inv.getStore().getId().equals(store.getId())) {
                throw new AppException(
                        HttpStatus.FORBIDDEN,
                        ErrorCode.FORBIDDEN,
                        "Bạn không có quyền xem lịch sử kho của cửa hàng khác");
            }
        }

        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt", "id"));

        Specification<InventoryMovement> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("store").get("id"), store.getId()));

            if (inventoryId != null) {
                predicates.add(cb.equal(root.get("inventory").get("id"), inventoryId));
            }
            if (movementType != null) {
                predicates.add(cb.equal(root.get("movementType"), movementType));
            }

            Join<InventoryMovement, Inventory> invJoin = root.join("inventory", JoinType.INNER);
            Join<Inventory, Product> prodJoin = invJoin.join("product", JoinType.LEFT);
            Join<Inventory, Ingredient> ingJoin = invJoin.join("ingredient", JoinType.LEFT);

            if (itemType == InventoryItemType.PRODUCT) {
                predicates.add(cb.isNotNull(invJoin.get("product")));
            } else if (itemType == InventoryItemType.INGREDIENT) {
                predicates.add(cb.isNotNull(invJoin.get("ingredient")));
            }

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(cb.coalesce(root.get("referenceCode"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(prodJoin.get("name"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(prodJoin.get("sku"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(ingJoin.get("name"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(ingJoin.get("code"), "")), pattern)
                ));
            }

            if (fromDate != null) {
                Instant start = fromDate.atStartOfDay(VIETNAM_ZONE).toInstant();
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), start));
            }
            if (toDate != null) {
                Instant endExclusive = toDate.plusDays(1).atStartOfDay(VIETNAM_ZONE).toInstant();
                predicates.add(cb.lessThan(root.get("createdAt"), endExclusive));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<InventoryMovementResponse> resultPage = movementRepository.findAll(spec, pageable)
                .map(this::toResponse);
        return PageResponse.from(resultPage);
    }

    public InventoryMovementResponse getMovement(Long ownerId, Long movementId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        InventoryMovement m = movementRepository.findByIdWithRelations(movementId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.MOVEMENT_NOT_FOUND,
                        "Không tìm thấy lịch sử biến động kho"));
        if (!m.getStore().getId().equals(store.getId())) {
            throw new AppException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.FORBIDDEN,
                    "Bạn không có quyền xem lịch sử kho của cửa hàng khác");
        }
        return toResponse(m);
    }

    private InventoryMovementResponse toResponse(InventoryMovement m) {
        Inventory inv = m.getInventory();
        boolean isIngredient = inv.getIngredient() != null;
        String itemType = isIngredient ? InventoryItemType.INGREDIENT.name() : InventoryItemType.PRODUCT.name();
        String itemCode = isIngredient ? inv.getIngredient().getCode() : inv.getProduct().getSku();
        String itemName = isIngredient ? inv.getIngredient().getName() : inv.getProduct().getName();
        String unitName = isIngredient ? inv.getIngredient().getUnit().getName() : inv.getProduct().getUnit().getName();
        String unitSymbol = isIngredient ? inv.getIngredient().getUnit().getSymbol() : inv.getProduct().getUnit().getSymbol();

        return new InventoryMovementResponse(
                m.getId(),
                m.getStore().getId(),
                inv.getId(),
                itemType,
                itemCode,
                itemName,
                unitName,
                unitSymbol,
                m.getMovementType().name(),
                m.getQuantityBefore(),
                m.getQuantityChange(),
                m.getQuantityAfter(),
                m.getCostBefore(),
                m.getCostAfter(),
                m.getReferenceType(),
                m.getReferenceId(),
                m.getReferenceCode(),
                m.getNote(),
                m.getCreatedBy().getId(),
                m.getCreatedBy().getFullName(),
                m.getCreatedAt()
        );
    }
}
