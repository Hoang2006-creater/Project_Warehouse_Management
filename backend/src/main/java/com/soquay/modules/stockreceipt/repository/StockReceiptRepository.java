package com.soquay.modules.stockreceipt.repository;

import com.soquay.modules.stockreceipt.entity.StockReceipt;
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

import java.util.Optional;

public interface StockReceiptRepository extends JpaRepository<StockReceipt, Long>, JpaSpecificationExecutor<StockReceipt> {

    @Override
    @EntityGraph(attributePaths = {"createdBy", "items"})
    @NonNull
    Page<StockReceipt> findAll(@Nullable Specification<StockReceipt> spec, @NonNull Pageable pageable);

    @Query("""
            SELECT DISTINCT r FROM StockReceipt r
            JOIN FETCH r.createdBy
            LEFT JOIN FETCH r.items it
            LEFT JOIN FETCH it.product
            LEFT JOIN FETCH it.ingredient
            LEFT JOIN FETCH it.unit
            LEFT JOIN FETCH it.baseUnit
            WHERE r.id = :id
            """)
    Optional<StockReceipt> findByIdWithItems(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM StockReceipt r WHERE r.id = :id")
    Optional<StockReceipt> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            SELECT DISTINCT r FROM StockReceipt r
            JOIN FETCH r.createdBy
            LEFT JOIN FETCH r.items it
            LEFT JOIN FETCH it.product
            LEFT JOIN FETCH it.ingredient
            LEFT JOIN FETCH it.unit
            LEFT JOIN FETCH it.baseUnit
            WHERE r.store.id = :storeId AND r.idempotencyKey = :idempotencyKey
            """)
    Optional<StockReceipt> findByStoreIdAndIdempotencyKey(
            @Param("storeId") Long storeId,
            @Param("idempotencyKey") String idempotencyKey
    );
}
