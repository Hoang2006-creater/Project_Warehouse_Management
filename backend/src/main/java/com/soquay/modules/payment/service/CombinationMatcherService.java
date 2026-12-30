package com.soquay.modules.payment.service;

import com.soquay.modules.payment.dto.response.CombinationMatchResponse;
import com.soquay.modules.payment.dto.response.CombinationMatchResponse.CandidateItem;
import com.soquay.modules.payment.dto.response.CombinationMatchResponse.CombinationCandidate;
import com.soquay.modules.product.entity.Product;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Bounded exact-sum product combination matcher for Common QR payment reconciliation (T07).
 * Given a bank transfer amount and a store's active products, finds single-item and multi-item
 * combinations whose selling prices sum exactly to the transfer amount.
 */
@Service
public class CombinationMatcherService {

    private static final int MAX_TOTAL_QUANTITY = 6;
    private static final int MAX_RESULTS = 15;
    private static final int MAX_SEARCH_NODES = 15_000;

    public CombinationMatchResponse findCombinations(BigDecimal targetAmount, List<Product> activeProducts) {
        BigDecimal normalizedTarget = targetAmount == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : targetAmount.setScale(2, RoundingMode.HALF_UP);

        long targetUnits = toMinorUnits(normalizedTarget);
        if (targetUnits <= 0 || activeProducts == null || activeProducts.isEmpty()) {
            return new CombinationMatchResponse(normalizedTarget, "NO_MATCH", 0, List.of());
        }

        // Filter valid products with 0 < price <= targetAmount, sorted DESC by price to prune quickly
        List<PricedProduct> priced = activeProducts.stream()
                .filter(p -> p.getSellingPrice() != null && p.getSellingPrice().compareTo(BigDecimal.ZERO) > 0)
                .map(p -> new PricedProduct(p, toMinorUnits(p.getSellingPrice().setScale(2, RoundingMode.HALF_UP))))
                .filter(pp -> pp.priceUnits() > 0 && pp.priceUnits() <= targetUnits)
                .sorted(Comparator.comparingLong(PricedProduct::priceUnits).reversed()
                        .thenComparing(pp -> pp.product().getName()))
                .toList();

        if (priced.isEmpty()) {
            return new CombinationMatchResponse(normalizedTarget, "NO_MATCH", 0, List.of());
        }

        List<CombinationCandidate> found = new ArrayList<>();
        int[] counts = new int[priced.size()];
        int[] visitedNodes = new int[]{0};

        // Iterative deepening by exact total item count (1, 2, ..., MAX_TOTAL_QUANTITY)
        // guarantees simplest / fewest-item combinations are always discovered first.
        for (int allowedQty = 1; allowedQty <= MAX_TOTAL_QUANTITY && found.size() < MAX_RESULTS && visitedNodes[0] < MAX_SEARCH_NODES; allowedQty++) {
            backtrack(priced, 0, targetUnits, allowedQty, counts, found, visitedNodes);
        }

        found.sort(Comparator.comparingInt(CombinationCandidate::totalQuantity)
                .thenComparingInt(c -> c.items().size())
                .thenComparing(CombinationCandidate::summaryLabel));

        String matchType;
        if (found.isEmpty()) {
            matchType = "NO_MATCH";
        } else if (found.size() == 1 && found.get(0).totalQuantity() == 1) {
            matchType = "SINGLE_EXACT";
        } else {
            matchType = "MULTIPLE_CANDIDATES";
        }

        return new CombinationMatchResponse(normalizedTarget, matchType, found.size(), found);
    }

    private void backtrack(
            List<PricedProduct> priced,
            int index,
            long remainingAmount,
            int remainingQty,
            int[] counts,
            List<CombinationCandidate> found,
            int[] visitedNodes
    ) {
        if (found.size() >= MAX_RESULTS || visitedNodes[0] >= MAX_SEARCH_NODES) {
            return;
        }
        visitedNodes[0]++;

        if (remainingAmount == 0 && remainingQty == 0) {
            found.add(buildCandidate(priced, counts));
            return;
        }
        if (remainingQty == 0 || remainingAmount <= 0 || index >= priced.size()) {
            return;
        }

        PricedProduct current = priced.get(index);
        long maxPossibleFromHere = current.priceUnits() * remainingQty;
        if (maxPossibleFromHere < remainingAmount) {
            // Products are sorted descending by price, so even taking remainingQty of current cannot reach remainingAmount
            return;
        }

        int maxTake = (int) Math.min(remainingQty, remainingAmount / current.priceUnits());
        for (int take = maxTake; take >= 0; take--) {
            counts[index] = take;
            backtrack(
                    priced,
                    index + 1,
                    remainingAmount - (current.priceUnits() * take),
                    remainingQty - take,
                    counts,
                    found,
                    visitedNodes
            );
            if (found.size() >= MAX_RESULTS || visitedNodes[0] >= MAX_SEARCH_NODES) {
                break;
            }
        }
        counts[index] = 0;
    }

    private CombinationCandidate buildCandidate(List<PricedProduct> priced, int[] counts) {
        List<CandidateItem> items = new ArrayList<>();
        int totalQty = 0;
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (int i = 0; i < priced.size(); i++) {
            if (counts[i] > 0) {
                Product p = priced.get(i).product();
                int qty = counts[i];
                BigDecimal unitPrice = p.getSellingPrice().setScale(2, RoundingMode.HALF_UP);
                BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(qty)).setScale(2, RoundingMode.HALF_UP);
                items.add(new CandidateItem(
                        p.getId(),
                        p.getSku(),
                        p.getName(),
                        p.getProductType().name(),
                        p.getUnit().getName(),
                        qty,
                        unitPrice,
                        lineTotal
                ));
                totalQty += qty;
                totalAmount = totalAmount.add(lineTotal);
            }
        }

        String label = items.stream()
                .map(it -> it.quantity() + "× " + it.name())
                .collect(Collectors.joining(" + "));

        return new CombinationCandidate(
                totalQty,
                totalAmount.setScale(2, RoundingMode.HALF_UP),
                label,
                items
        );
    }

    private long toMinorUnits(BigDecimal amount) {
        return amount.movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValue();
    }

    private record PricedProduct(Product product, long priceUnits) {
    }
}
