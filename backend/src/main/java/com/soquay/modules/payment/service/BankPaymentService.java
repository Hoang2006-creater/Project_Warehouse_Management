package com.soquay.modules.payment.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.dto.PageResponse;
import com.soquay.common.exception.AppException;
import com.soquay.modules.order.entity.Order;
import com.soquay.modules.order.enums.OrderPaymentMethod;
import com.soquay.modules.order.enums.OrderSource;
import com.soquay.modules.order.service.OrderService;
import com.soquay.modules.payment.dto.request.ConfirmBankTransactionRequest;
import com.soquay.modules.payment.dto.request.SimulateTransactionRequest;
import com.soquay.modules.payment.dto.request.UpsertQrConfigRequest;
import com.soquay.modules.payment.dto.response.BankTransactionListResponse;
import com.soquay.modules.payment.dto.response.BankTransactionResponse;
import com.soquay.modules.payment.dto.response.CombinationMatchResponse;
import com.soquay.modules.payment.dto.response.QrConfigResponse;
import com.soquay.modules.payment.entity.BankTransaction;
import com.soquay.modules.payment.entity.StorePaymentConfig;
import com.soquay.modules.payment.enums.BankTransactionMatchStatus;
import com.soquay.modules.payment.enums.BankTransactionSource;
import com.soquay.modules.payment.repository.BankTransactionRepository;
import com.soquay.modules.payment.repository.StorePaymentConfigRepository;
import com.soquay.modules.product.entity.Product;
import com.soquay.modules.product.repository.ProductRepository;
import com.soquay.modules.store.entity.Store;
import com.soquay.modules.store.service.CodeSequenceService;
import com.soquay.modules.store.service.StoreService;
import com.soquay.modules.user.entity.User;
import com.soquay.modules.user.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class BankPaymentService {

    private final StorePaymentConfigRepository qrConfigRepository;
    private final BankTransactionRepository transactionRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final StoreService storeService;
    private final CodeSequenceService codeSequenceService;
    private final CombinationMatcherService combinationMatcherService;
    private final OrderService orderService;

    @Transactional(readOnly = true)
    public QrConfigResponse getQrConfig(Long ownerId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        return qrConfigRepository.findByStoreId(store.getId())
                .map(cfg -> toQrResponse(cfg, store.getName()))
                .orElse(null);
    }

    @Transactional(rollbackFor = Exception.class)
    public QrConfigResponse upsertQrConfig(Long ownerId, UpsertQrConfigRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        StorePaymentConfig config = qrConfigRepository.findByStoreId(store.getId())
                .orElseGet(() -> StorePaymentConfig.builder().store(store).build());

        config.setBankCode(request.bankCode().trim().toUpperCase(Locale.ROOT));
        config.setBankName(request.bankName().trim());
        config.setAccountNumber(request.accountNumber().trim());
        config.setAccountHolder(request.accountHolder().trim().toUpperCase(Locale.ROOT));
        config.setQrTemplate(
                request.qrTemplate() != null && !request.qrTemplate().isBlank()
                        ? request.qrTemplate().trim()
                        : "compact2"
        );
        config.setDefaultDescription(trimToNull(request.defaultDescription()));
        config.setActive(true);

        StorePaymentConfig saved = qrConfigRepository.saveAndFlush(config);
        return toQrResponse(saved, store.getName());
    }

    @Transactional(readOnly = true)
    public BankTransactionListResponse listTransactions(
            Long ownerId,
            String keyword,
            BankTransactionMatchStatus status,
            int page,
            int size
    ) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Pageable pageable = PageRequest.of(
                Math.max(0, page),
                Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Direction.DESC, "transactionAt", "id")
        );

        Specification<BankTransaction> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("store").get("id"), store.getId()));
            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("transactionCode")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("transferContent"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("senderName"), "")), pattern)
                ));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("matchStatus"), status));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<BankTransactionResponse> resultPage = transactionRepository.findAll(spec, pageable)
                .map(this::toTxResponse);

        long pendingCount = transactionRepository.countByStoreIdAndMatchStatus(store.getId(), BankTransactionMatchStatus.PENDING);
        long confirmedCount = transactionRepository.countByStoreIdAndMatchStatus(store.getId(), BankTransactionMatchStatus.CONFIRMED);
        long ignoredCount = transactionRepository.countByStoreIdAndMatchStatus(store.getId(), BankTransactionMatchStatus.IGNORED);

        return new BankTransactionListResponse(
                PageResponse.from(resultPage),
                pendingCount,
                confirmedCount,
                ignoredCount
        );
    }

    @Transactional(rollbackFor = Exception.class)
    public BankTransactionResponse simulateIncomingTransaction(Long ownerId, SimulateTransactionRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        StorePaymentConfig config = qrConfigRepository.findByStoreId(store.getId()).orElse(null);

        String bankCode = config != null ? config.getBankCode() : "MB";
        String accountNumber = config != null ? config.getAccountNumber() : "SIMULATED";
        String txCode = codeSequenceService.nextBankTransactionCode(store.getId());
        BigDecimal amount = request.amount().setScale(2, RoundingMode.HALF_UP);

        BankTransaction tx = BankTransaction.builder()
                .store(store)
                .transactionCode(txCode)
                .bankCode(bankCode)
                .accountNumber(accountNumber)
                .amount(amount)
                .transferContent(
                        trimToNull(request.transferContent()) != null
                                ? request.transferContent().trim()
                                : "Chuyen khoan QR chung " + store.getName()
                )
                .senderName(trimToNull(request.senderName()) != null ? request.senderName().trim() : "Khách lẻ chuyển khoản")
                .source(BankTransactionSource.SIMULATED)
                .matchStatus(BankTransactionMatchStatus.PENDING)
                .transactionAt(request.transactionAt() != null ? request.transactionAt() : Instant.now())
                .build();

        BankTransaction saved = transactionRepository.saveAndFlush(tx);
        return toTxResponse(saved);
    }

    @Transactional(readOnly = true)
    public CombinationMatchResponse getSuggestionsForTransaction(Long ownerId, Long transactionId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        BankTransaction tx = transactionRepository.findByIdWithRelations(transactionId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND, ErrorCode.BANK_TRANSACTION_NOT_FOUND, "Không tìm thấy giao dịch ngân hàng"));
        assertOwnership(tx, store.getId());

        List<Product> activeProducts = productRepository.findAllActiveByStoreWithRelations(store.getId());
        return combinationMatcherService.findCombinations(tx.getAmount(), activeProducts);
    }

    @Transactional(readOnly = true)
    public CombinationMatchResponse matchAmount(Long ownerId, BigDecimal amount) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        List<Product> activeProducts = productRepository.findAllActiveByStoreWithRelations(store.getId());
        return combinationMatcherService.findCombinations(amount, activeProducts);
    }

    /**
     * Atomically confirms a PENDING bank transaction (T07):
     * 1) Locks bank_transactions (PESSIMISTIC_WRITE) to prevent duplicate confirmation / double deduction.
     * 2) Creates a real COMPLETED Order (orderSource = COMMON_QR) with frozen selling price & COGS snapshots.
     * 3) Deducts DIRECT_SALE product inventory or MADE_TO_ORDER recipe ingredients atomically via OrderService -> StockDeductionService.
     * 4) Links matched_order_id and updates match_status = CONFIRMED.
     */
    @Transactional(rollbackFor = Exception.class)
    public BankTransactionResponse confirmTransaction(
            Long ownerId,
            Long transactionId,
            ConfirmBankTransactionRequest request
    ) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        User actor = userRepository.findById(ownerId)
                .orElseThrow(() -> new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, "Không tìm thấy người dùng"));

        BankTransaction tx = transactionRepository.findByIdForUpdate(transactionId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND, ErrorCode.BANK_TRANSACTION_NOT_FOUND, "Không tìm thấy giao dịch ngân hàng"));
        assertOwnership(tx, store.getId());

        if (tx.getMatchStatus() == BankTransactionMatchStatus.CONFIRMED) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.BANK_TRANSACTION_INVALID_STATUS,
                    "Giao dịch ngân hàng này đã được xác nhận và trừ kho trước đó");
        }
        if (tx.getMatchStatus() == BankTransactionMatchStatus.IGNORED) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.BANK_TRANSACTION_INVALID_STATUS,
                    "Không thể xác nhận giao dịch đã bị bỏ qua");
        }

        Instant now = Instant.now();
        String orderNote = "Đối soát QR chung " + tx.getTransactionCode()
                + (request.note() != null && !request.note().isBlank() ? " - " + request.note().trim() : "");

        Order order = orderService.createAndDeductOrder(
                store,
                actor,
                request.items(),
                BigDecimal.ZERO,
                OrderPaymentMethod.COMMON_QR,
                OrderSource.COMMON_QR,
                tx.getSenderName(),
                null,
                orderNote,
                tx.getTransactionAt(),
                "Đối soát QR chung đơn"
        );

        tx.setMatchedOrder(order);
        tx.setMatchStatus(BankTransactionMatchStatus.CONFIRMED);
        tx.setConfirmedBy(actor);
        tx.setConfirmedAt(now);
        transactionRepository.saveAndFlush(tx);

        return transactionRepository.findByIdWithRelations(tx.getId())
                .map(this::toTxResponse)
                .orElseThrow();
    }

    @Transactional(rollbackFor = Exception.class)
    public BankTransactionResponse ignoreTransaction(Long ownerId, Long transactionId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        User actor = userRepository.findById(ownerId)
                .orElseThrow(() -> new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, "Không tìm thấy người dùng"));

        BankTransaction tx = transactionRepository.findByIdForUpdate(transactionId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND, ErrorCode.BANK_TRANSACTION_NOT_FOUND, "Không tìm thấy giao dịch ngân hàng"));
        assertOwnership(tx, store.getId());

        if (tx.getMatchStatus() != BankTransactionMatchStatus.PENDING) {
            throw new AppException(
                    HttpStatus.CONFLICT,
                    ErrorCode.BANK_TRANSACTION_INVALID_STATUS,
                    "Chỉ có thể bỏ qua giao dịch đang chờ xác nhận");
        }

        tx.setMatchStatus(BankTransactionMatchStatus.IGNORED);
        tx.setConfirmedBy(actor);
        tx.setConfirmedAt(Instant.now());
        transactionRepository.saveAndFlush(tx);
        return toTxResponse(tx);
    }

    private void assertOwnership(BankTransaction tx, Long storeId) {
        if (!tx.getStore().getId().equals(storeId)) {
            throw new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền truy cập giao dịch của cửa hàng khác");
        }
    }

    private QrConfigResponse toQrResponse(StorePaymentConfig cfg, String storeName) {
        String encodedName = URLEncoder.encode(cfg.getAccountHolder(), StandardCharsets.UTF_8);
        String encodedInfo = cfg.getDefaultDescription() != null
                ? "&addInfo=" + URLEncoder.encode(cfg.getDefaultDescription(), StandardCharsets.UTF_8)
                : "";
        String qrUrl = String.format(
                "https://img.vietqr.io/image/%s-%s-%s.png?accountName=%s%s",
                cfg.getBankCode(),
                cfg.getAccountNumber(),
                cfg.getQrTemplate(),
                encodedName,
                encodedInfo
        );
        return new QrConfigResponse(
                cfg.getId(),
                cfg.getStore().getId(),
                storeName,
                cfg.getBankCode(),
                cfg.getBankName(),
                cfg.getAccountNumber(),
                cfg.getAccountHolder(),
                cfg.getQrTemplate(),
                cfg.getDefaultDescription(),
                cfg.isActive(),
                qrUrl,
                cfg.getUpdatedAt()
        );
    }

    private BankTransactionResponse toTxResponse(BankTransaction tx) {
        return new BankTransactionResponse(
                tx.getId(),
                tx.getStore().getId(),
                tx.getTransactionCode(),
                tx.getBankCode(),
                tx.getAccountNumber(),
                tx.getAmount(),
                tx.getTransferContent(),
                tx.getSenderName(),
                tx.getSource().name(),
                tx.getMatchStatus().name(),
                tx.getMatchedOrder() != null ? tx.getMatchedOrder().getId() : null,
                tx.getMatchedOrder() != null ? tx.getMatchedOrder().getOrderCode() : null,
                tx.getConfirmedBy() != null ? tx.getConfirmedBy().getFullName() : null,
                tx.getTransactionAt(),
                tx.getConfirmedAt(),
                tx.getCreatedAt()
        );
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
