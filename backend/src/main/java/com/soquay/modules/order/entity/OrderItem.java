package com.soquay.modules.order.entity;

import com.soquay.modules.product.entity.Product;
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
@Table(name = "order_items")
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(name = "product_sku_snapshot", nullable = false, length = 100)
    private String productSkuSnapshot;

    @Column(name = "product_name_snapshot", nullable = false, length = 200)
    private String productNameSnapshot;

    @Column(name = "product_type_snapshot", nullable = false, length = 30)
    private String productTypeSnapshot;

    @Column(name = "unit_name_snapshot", nullable = false, length = 50)
    private String unitNameSnapshot;

    @Column(name = "quantity", nullable = false, precision = 19, scale = 6)
    private BigDecimal quantity;

    @Column(name = "selling_price_snapshot", nullable = false, precision = 19, scale = 2)
    private BigDecimal sellingPriceSnapshot;

    @Builder.Default
    @Column(name = "unit_cost_snapshot", nullable = false, precision = 24, scale = 8)
    private BigDecimal unitCostSnapshot = BigDecimal.ZERO;

    @Column(name = "line_total", nullable = false, precision = 19, scale = 2)
    private BigDecimal lineTotal;

    @Builder.Default
    @Column(name = "line_cost", nullable = false, precision = 19, scale = 2)
    private BigDecimal lineCost = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "line_profit", nullable = false, precision = 19, scale = 2)
    private BigDecimal lineProfit = BigDecimal.ZERO;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }
}
