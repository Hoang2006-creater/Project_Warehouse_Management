package com.soquay.modules.stockreceipt.repository;

import com.soquay.modules.stockreceipt.entity.StockReceiptItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StockReceiptItemRepository extends JpaRepository<StockReceiptItem, Long> {

    boolean existsByIngredientId(Long ingredientId);

    boolean existsByProductId(Long productId);
}
