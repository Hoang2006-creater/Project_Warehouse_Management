package com.soquay.modules.category.repository;

import com.soquay.modules.category.entity.Category;
import com.soquay.modules.category.enums.CategoryStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    @Query("""
            SELECT c FROM Category c
            WHERE c.store.id = :storeId
              AND c.deletedAt IS NULL
              AND (:status IS NULL OR c.status = :status)
              AND (:keyword IS NULL OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
            ORDER BY c.sortOrder ASC, c.id ASC
            """)
    List<Category> searchActiveByStore(
            @Param("storeId") Long storeId,
            @Param("status") CategoryStatus status,
            @Param("keyword") String keyword
    );

    Optional<Category> findByIdAndDeletedAtIsNull(Long id);

    boolean existsByStoreIdAndNormalizedNameAndDeletedAtIsNull(Long storeId, String normalizedName);

    boolean existsByStoreIdAndNormalizedNameAndDeletedAtIsNullAndIdNot(Long storeId, String normalizedName, Long excludeId);

    long countByStoreIdAndDeletedAtIsNull(Long storeId);
}
