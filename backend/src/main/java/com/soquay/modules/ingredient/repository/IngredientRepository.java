package com.soquay.modules.ingredient.repository;

import com.soquay.modules.ingredient.entity.Ingredient;
import com.soquay.modules.ingredient.enums.IngredientStatus;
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

import java.util.List;
import java.util.Optional;

public interface IngredientRepository extends JpaRepository<Ingredient, Long>, JpaSpecificationExecutor<Ingredient> {

    @Override
    @EntityGraph(attributePaths = {"unit"})
    @NonNull
    Page<Ingredient> findAll(@Nullable Specification<Ingredient> spec, @NonNull Pageable pageable);

    @Query("SELECT i FROM Ingredient i JOIN FETCH i.unit WHERE i.id = :id AND i.deletedAt IS NULL")
    Optional<Ingredient> findByIdAndDeletedAtIsNullWithUnit(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Ingredient i JOIN FETCH i.unit WHERE i.id = :id AND i.deletedAt IS NULL")
    Optional<Ingredient> findByIdForUpdate(@Param("id") Long id);

    @Query("SELECT i FROM Ingredient i JOIN FETCH i.unit WHERE i.store.id = :storeId AND i.deletedAt IS NULL ORDER BY i.id ASC")
    List<Ingredient> findAllActiveByStoreWithUnit(@Param("storeId") Long storeId);

    boolean existsByStoreIdAndCodeAndDeletedAtIsNull(Long storeId, String code);

    boolean existsByStoreIdAndCodeAndDeletedAtIsNullAndIdNot(Long storeId, String code, Long excludeId);

    long countByStoreIdAndDeletedAtIsNull(Long storeId);

    long countByStoreIdAndStatusAndDeletedAtIsNull(Long storeId, IngredientStatus status);
}
