package com.soquay.modules.inventorymovement.repository;

import com.soquay.modules.inventorymovement.entity.InventoryMovement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.lang.NonNull;
import org.springframework.lang.Nullable;

import java.util.Optional;

public interface InventoryMovementRepository extends JpaRepository<InventoryMovement, Long>, JpaSpecificationExecutor<InventoryMovement> {

    @Override
    @EntityGraph(attributePaths = {
            "inventory",
            "inventory.product",
            "inventory.product.unit",
            "inventory.ingredient",
            "inventory.ingredient.unit",
            "createdBy"
    })
    @NonNull
    Page<InventoryMovement> findAll(@Nullable Specification<InventoryMovement> spec, @NonNull Pageable pageable);

    @Query("""
            SELECT m FROM InventoryMovement m
            JOIN FETCH m.inventory inv
            LEFT JOIN FETCH inv.product p
            LEFT JOIN FETCH p.unit
            LEFT JOIN FETCH inv.ingredient ing
            LEFT JOIN FETCH ing.unit
            JOIN FETCH m.createdBy
            WHERE m.id = :id
            """)
    Optional<InventoryMovement> findByIdWithRelations(@Param("id") Long id);
}
