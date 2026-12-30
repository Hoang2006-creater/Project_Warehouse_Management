package com.soquay.modules.payment.repository;

import com.soquay.modules.payment.entity.BankTransaction;
import com.soquay.modules.payment.enums.BankTransactionMatchStatus;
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

public interface BankTransactionRepository extends JpaRepository<BankTransaction, Long>, JpaSpecificationExecutor<BankTransaction> {

    @Override
    @EntityGraph(attributePaths = {"matchedOrder", "confirmedBy"})
    @NonNull
    Page<BankTransaction> findAll(@Nullable Specification<BankTransaction> spec, @NonNull Pageable pageable);

    @Query("""
            SELECT tx FROM BankTransaction tx
            LEFT JOIN FETCH tx.matchedOrder
            LEFT JOIN FETCH tx.confirmedBy
            WHERE tx.id = :id
            """)
    Optional<BankTransaction> findByIdWithRelations(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT tx FROM BankTransaction tx WHERE tx.id = :id")
    Optional<BankTransaction> findByIdForUpdate(@Param("id") Long id);

    long countByStoreIdAndMatchStatus(Long storeId, BankTransactionMatchStatus status);
}
