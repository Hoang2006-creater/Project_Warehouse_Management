package com.soquay.modules.inventory.repository;

import com.soquay.modules.inventory.entity.Inventory;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface InventoryRepository extends JpaRepository<Inventory, Long> {

    @Query("""
            SELECT inv FROM Inventory inv
            LEFT JOIN FETCH inv.product p
            LEFT JOIN FETCH p.unit
            LEFT JOIN FETCH p.category
            LEFT JOIN FETCH inv.ingredient ing
            LEFT JOIN FETCH ing.unit
            WHERE inv.store.id = :storeId
              AND ((inv.product IS NOT NULL AND p.deletedAt IS NULL)
                OR (inv.ingredient IS NOT NULL AND ing.deletedAt IS NULL))
            ORDER BY inv.updatedAt DESC, inv.id DESC
            """)
    List<Inventory> findAllActiveByStoreWithRelations(@Param("storeId") Long storeId);

    @Query("""
            SELECT inv FROM Inventory inv
            LEFT JOIN FETCH inv.product p
            LEFT JOIN FETCH p.unit
            LEFT JOIN FETCH p.category
            LEFT JOIN FETCH inv.ingredient ing
            LEFT JOIN FETCH ing.unit
            WHERE inv.id = :id
            """)
    Optional<Inventory> findByIdWithRelations(@Param("id") Long id);

    Optional<Inventory> findByStoreIdAndIngredientId(Long storeId, Long ingredientId);

    Optional<Inventory> findByStoreIdAndProductId(Long storeId, Long productId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT inv FROM Inventory inv WHERE inv.store.id = :storeId AND inv.product.id = :productId")
    Optional<Inventory> findByStoreIdAndProductIdForUpdate(
            @Param("storeId") Long storeId,
            @Param("productId") Long productId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT inv FROM Inventory inv WHERE inv.store.id = :storeId AND inv.ingredient.id = :ingredientId")
    Optional<Inventory> findByStoreIdAndIngredientIdForUpdate(
            @Param("storeId") Long storeId,
            @Param("ingredientId") Long ingredientId
    );

    @Query("SELECT inv FROM Inventory inv WHERE inv.store.id = :storeId AND inv.ingredient.id IN :ingredientIds")
    List<Inventory> findAllByStoreIdAndIngredientIdIn(
            @Param("storeId") Long storeId,
            @Param("ingredientIds") List<Long> ingredientIds
    );
}
