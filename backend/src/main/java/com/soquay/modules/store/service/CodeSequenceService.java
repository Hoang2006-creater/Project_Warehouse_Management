package com.soquay.modules.store.service;

import com.soquay.modules.store.entity.CodeSequence;
import com.soquay.modules.store.repository.CodeSequenceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

/**
 * Generates concurrency-safe sequential business codes per store (e.g., NL000001, PN202612170001)
 * using PESSIMISTIC_WRITE locking on code_sequences instead of COUNT(*).
 */
@Service
@RequiredArgsConstructor
public class CodeSequenceService {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter RECEIPT_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final CodeSequenceRepository codeSequenceRepository;

    @Transactional(propagation = Propagation.MANDATORY)
    public String nextIngredientCode(Long storeId) {
        long next = incrementSequence(storeId, "INGREDIENT");
        return String.format("NL%06d", next);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public String nextStockReceiptCode(Long storeId) {
        String datePart = LocalDate.now(VIETNAM_ZONE).format(RECEIPT_DATE_FMT);
        long next = incrementSequence(storeId, "RECEIPT_" + datePart);
        return String.format("PN%s%04d", datePart, next);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public String nextStockIssueCode(Long storeId) {
        String datePart = LocalDate.now(VIETNAM_ZONE).format(RECEIPT_DATE_FMT);
        long next = incrementSequence(storeId, "ISSUE_" + datePart);
        return String.format("PX%s%04d", datePart, next);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public String nextOrderCode(Long storeId) {
        String datePart = LocalDate.now(VIETNAM_ZONE).format(RECEIPT_DATE_FMT);
        long next = incrementSequence(storeId, "ORDER_" + datePart);
        return String.format("DH%s%04d", datePart, next);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public String nextBankTransactionCode(Long storeId) {
        String datePart = LocalDate.now(VIETNAM_ZONE).format(RECEIPT_DATE_FMT);
        long next = incrementSequence(storeId, "BANKTX_" + datePart);
        return String.format("GD%s%04d", datePart, next);
    }

    private long incrementSequence(Long storeId, String seqKey) {
        CodeSequence sequence = codeSequenceRepository.findByStoreIdAndSeqKeyForUpdate(storeId, seqKey)
                .orElseGet(() -> codeSequenceRepository.saveAndFlush(
                        CodeSequence.builder()
                                .storeId(storeId)
                                .seqKey(seqKey)
                                .lastValue(0L)
                                .build()
                ));
        long nextVal = sequence.getLastValue() + 1L;
        sequence.setLastValue(nextVal);
        codeSequenceRepository.saveAndFlush(sequence);
        return nextVal;
    }
}
