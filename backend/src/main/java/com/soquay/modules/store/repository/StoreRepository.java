package com.soquay.modules.store.repository;

import com.soquay.modules.store.entity.Store;
import com.soquay.modules.store.enums.StoreStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface StoreRepository extends JpaRepository<Store, Long> {

    @Query("SELECT s FROM Store s LEFT JOIN FETCH s.businessType WHERE s.owner.id = :ownerId AND s.status = :status ORDER BY s.id ASC")
    Optional<Store> findFirstByOwnerIdAndStatusWithBusinessType(
            @Param("ownerId") Long ownerId,
            @Param("status") StoreStatus status
    );

    @Query("SELECT s FROM Store s LEFT JOIN FETCH s.businessType WHERE s.id = :id")
    Optional<Store> findByIdWithBusinessType(@Param("id") Long id);
}
