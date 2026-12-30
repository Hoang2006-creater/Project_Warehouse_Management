package com.soquay.modules.payment.entity;

import com.soquay.common.entity.BaseEntity;
import com.soquay.modules.order.entity.Order;
import com.soquay.modules.payment.enums.BankTransactionMatchStatus;
import com.soquay.modules.payment.enums.BankTransactionSource;
import com.soquay.modules.store.entity.Store;
import com.soquay.modules.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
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
@Table(name = "bank_transactions")
public class BankTransaction extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "store_id", nullable = false)
    private Store store;

    @Column(name = "transaction_code", nullable = false, length = 100)
    private String transactionCode;

    @Column(name = "bank_code", nullable = false, length = 30)
    private String bankCode;

    @Column(name = "account_number", nullable = false, length = 50)
    private String accountNumber;

    @Column(name = "amount", nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;

    @Column(name = "transfer_content", length = 500)
    private String transferContent;

    @Column(name = "sender_name", length = 150)
    private String senderName;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "source", nullable = false, length = 30)
    private BankTransactionSource source = BankTransactionSource.SIMULATED;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "match_status", nullable = false, length = 30)
    private BankTransactionMatchStatus matchStatus = BankTransactionMatchStatus.PENDING;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "matched_order_id")
    private Order matchedOrder;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "confirmed_by")
    private User confirmedBy;

    @Column(name = "transaction_at", nullable = false)
    private Instant transactionAt;

    @Column(name = "confirmed_at")
    private Instant confirmedAt;
}
