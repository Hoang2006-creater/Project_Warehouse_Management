package com.soquay.modules.stockreceipt.entity;

import com.soquay.modules.ingredient.entity.Ingredient;
import com.soquay.modules.product.entity.Product;
import com.soquay.modules.unit.entity.Unit;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "stock_receipt_items")
public class StockReceiptItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "receipt_id", nullable = false)
    private StockReceipt receipt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ingredient_id")
    private Ingredient ingredient;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "unit_id", nullable = false)
    private Unit unit;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "base_unit_id", nullable = false)
    private Unit baseUnit;

    @Column(name = "item_name_snapshot", nullable = false, length = 200)
    private String itemNameSnapshot;

    @Column(name = "unit_name_snapshot", nullable = false, length = 50)
    private String unitNameSnapshot;

    @Column(name = "base_unit_name_snapshot", nullable = false, length = 50)
    private String baseUnitNameSnapshot;

    @Column(name = "quantity", nullable = false, precision = 19, scale = 6)
    private BigDecimal quantity;

    @Builder.Default
    @Column(name = "conversion_factor", nullable = false, precision = 19, scale = 6)
    private BigDecimal conversionFactor = BigDecimal.ONE;

    @Column(name = "base_quantity", nullable = false, precision = 19, scale = 6)
    private BigDecimal baseQuantity;

    @Column(name = "unit_price", nullable = false, precision = 24, scale = 8)
    private BigDecimal unitPrice;

    @Column(name = "base_unit_price", nullable = false, precision = 24, scale = 8)
    private BigDecimal baseUnitPrice;

    @Column(name = "total_price", nullable = false, precision = 19, scale = 2)
    private BigDecimal totalPrice;

    @Builder.Default
    @Column(name = "allocated_discount", nullable = false, precision = 19, scale = 2)
    private BigDecimal allocatedDiscount = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "net_total_price", nullable = false, precision = 19, scale = 2)
    private BigDecimal netTotalPrice = BigDecimal.ZERO;

    @Column(name = "previous_quantity", precision = 19, scale = 6)
    private BigDecimal previousQuantity;

    @Column(name = "previous_average_cost", precision = 24, scale = 8)
    private BigDecimal previousAverageCost;

    @Column(name = "new_quantity", precision = 19, scale = 6)
    private BigDecimal newQuantity;

    @Column(name = "new_average_cost", precision = 24, scale = 8)
    private BigDecimal newAverageCost;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }
}
