package com.soquay.modules.order.repository;

import com.soquay.modules.order.entity.Order;
import com.soquay.modules.order.enums.OrderStatus;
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

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    @Override
    @EntityGraph(attributePaths = {"createdBy", "items"})
    @NonNull
    Page<Order> findAll(@Nullable Specification<Order> spec, @NonNull Pageable pageable);

    @Query("""
            SELECT DISTINCT o FROM Order o
            JOIN FETCH o.createdBy
            LEFT JOIN FETCH o.items it
            LEFT JOIN FETCH it.product
            WHERE o.id = :id
            """)
    Optional<Order> findByIdWithItems(@Param("id") Long id);

    List<Order> findAllByStoreIdAndStatus(Long storeId, OrderStatus status);

    List<Order> findAllByStoreIdAndStatusAndOrderedAtGreaterThanEqual(
            Long storeId,
            OrderStatus status,
            Instant fromInclusive
    );
}
