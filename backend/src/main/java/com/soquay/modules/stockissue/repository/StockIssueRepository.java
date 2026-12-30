package com.soquay.modules.stockissue.repository;

import com.soquay.modules.stockissue.entity.StockIssue;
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

public interface StockIssueRepository extends JpaRepository<StockIssue, Long>, JpaSpecificationExecutor<StockIssue> {

    @Override
    @EntityGraph(attributePaths = {"createdBy", "items"})
    @NonNull
    Page<StockIssue> findAll(@Nullable Specification<StockIssue> spec, @NonNull Pageable pageable);

    @Query("""
            SELECT DISTINCT i FROM StockIssue i
            JOIN FETCH i.createdBy
            LEFT JOIN FETCH i.items it
            LEFT JOIN FETCH it.product
            LEFT JOIN FETCH it.ingredient
            LEFT JOIN FETCH it.unit
            LEFT JOIN FETCH it.baseUnit
            WHERE i.id = :id
            """)
    Optional<StockIssue> findByIdWithItems(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM StockIssue i WHERE i.id = :id")
    Optional<StockIssue> findByIdForUpdate(@Param("id") Long id);
}
