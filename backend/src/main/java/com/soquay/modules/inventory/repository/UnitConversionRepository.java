package com.soquay.modules.inventory.repository;

import com.soquay.modules.inventory.entity.UnitConversion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UnitConversionRepository extends JpaRepository<UnitConversion, Long> {

    @Query("""
            SELECT uc FROM UnitConversion uc
            JOIN FETCH uc.fromUnit
            JOIN FETCH uc.toUnit
            WHERE uc.store.id = :storeId
            ORDER BY uc.id ASC
            """)
    List<UnitConversion> findAllByStoreIdWithUnits(@Param("storeId") Long storeId);

    @Query("""
            SELECT uc FROM UnitConversion uc
            JOIN FETCH uc.fromUnit
            JOIN FETCH uc.toUnit
            WHERE uc.store.id = :storeId
              AND uc.ingredient.id = :ingredientId
              AND uc.fromUnit.id = :fromUnitId
              AND uc.toUnit.id = :toUnitId
            """)
    Optional<UnitConversion> findByIngredientConversion(
            @Param("storeId") Long storeId,
            @Param("ingredientId") Long ingredientId,
            @Param("fromUnitId") Long fromUnitId,
            @Param("toUnitId") Long toUnitId
    );

    @Query("""
            SELECT uc FROM UnitConversion uc
            JOIN FETCH uc.fromUnit
            JOIN FETCH uc.toUnit
            WHERE uc.store.id = :storeId
              AND uc.product.id = :productId
              AND uc.fromUnit.id = :fromUnitId
              AND uc.toUnit.id = :toUnitId
            """)
    Optional<UnitConversion> findByProductConversion(
            @Param("storeId") Long storeId,
            @Param("productId") Long productId,
            @Param("fromUnitId") Long fromUnitId,
            @Param("toUnitId") Long toUnitId
    );
}
