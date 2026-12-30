package com.soquay.modules.product.repository;

import com.soquay.modules.product.entity.Product;
import com.soquay.modules.product.enums.ProductStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.lang.NonNull;
import org.springframework.lang.Nullable;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    @Override
    @EntityGraph(attributePaths = {"category", "unit"})
    @NonNull
    Page<Product> findAll(@Nullable Specification<Product> spec, @NonNull Pageable pageable);

    @Query("""
            SELECT p FROM Product p
            LEFT JOIN FETCH p.category
            JOIN FETCH p.unit
            WHERE p.id = :id AND p.deletedAt IS NULL
            """)
    Optional<Product> findByIdAndDeletedAtIsNullWithRelations(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p JOIN FETCH p.unit WHERE p.id = :id AND p.deletedAt IS NULL")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.unit
            LEFT JOIN FETCH p.category
            WHERE p.store.id = :storeId
              AND p.deletedAt IS NULL
              AND p.productType = com.soquay.modules.product.enums.ProductType.DIRECT_SALE
            ORDER BY p.id ASC
            """)
    List<Product> findAllDirectSaleByStoreWithRelations(@Param("storeId") Long storeId);

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.unit
            LEFT JOIN FETCH p.category
            WHERE p.store.id = :storeId
              AND p.deletedAt IS NULL
              AND p.productType = com.soquay.modules.product.enums.ProductType.MADE_TO_ORDER
            ORDER BY p.name ASC, p.id ASC
            """)
    List<Product> findAllMadeToOrderByStoreWithRelations(@Param("storeId") Long storeId);

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.unit
            LEFT JOIN FETCH p.category
            WHERE p.store.id = :storeId
              AND p.deletedAt IS NULL
              AND p.status = com.soquay.modules.product.enums.ProductStatus.ACTIVE
            ORDER BY p.name ASC, p.id ASC
            """)
    List<Product> findAllActiveByStoreWithRelations(@Param("storeId") Long storeId);

    @Query("""
            SELECT p FROM Product p
            LEFT JOIN FETCH p.category
            JOIN FETCH p.unit
            WHERE p.store.id = :storeId
              AND p.deletedAt IS NULL
              AND p.status = :status
              AND p.sellingPrice = :amount
              AND (:excludeId IS NULL OR p.id <> :excludeId)
            ORDER BY p.name ASC, p.id ASC
            """)
    List<Product> findByStoreAndExactPrice(
            @Param("storeId") Long storeId,
            @Param("status") ProductStatus status,
            @Param("amount") BigDecimal amount,
            @Param("excludeId") Long excludeId
    );

    boolean existsByStoreIdAndSkuAndDeletedAtIsNull(Long storeId, String sku);

    boolean existsByStoreIdAndSkuAndDeletedAtIsNullAndIdNot(Long storeId, String sku, Long excludeId);

    long countByStoreIdAndDeletedAtIsNull(Long storeId);

    long countByStoreIdAndStatusAndDeletedAtIsNull(Long storeId, ProductStatus status);

    long countByStoreIdAndCategoryIdAndDeletedAtIsNull(Long storeId, Long categoryId);

    @Query("""
            SELECT p.category.id, COUNT(p.id)
            FROM Product p
            WHERE p.store.id = :storeId
              AND p.deletedAt IS NULL
              AND p.category IS NOT NULL
            GROUP BY p.category.id
            """)
    List<Object[]> countNonDeletedGroupedByCategory(@Param("storeId") Long storeId);
}
