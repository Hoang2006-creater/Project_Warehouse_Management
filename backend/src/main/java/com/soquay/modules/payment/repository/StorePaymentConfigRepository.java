package com.soquay.modules.payment.repository;

import com.soquay.modules.payment.entity.StorePaymentConfig;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface StorePaymentConfigRepository extends JpaRepository<StorePaymentConfig, Long> {
    Optional<StorePaymentConfig> findByStoreId(Long storeId);
}
