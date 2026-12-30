package com.soquay.modules.order.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.dto.PageResponse;
import com.soquay.common.exception.AppException;
import com.soquay.modules.inventory.service.AverageCostService;
import com.soquay.modules.inventory.service.StockDeductionService;
import com.soquay.modules.order.dto.request.CreateOrderRequest;
import com.soquay.modules.order.dto.request.OrderItemRequest;
import com.soquay.modules.order.dto.response.OrderItemResponse;
import com.soquay.modules.order.dto.response.OrderResponse;
import com.soquay.modules.order.dto.response.OrderSummaryResponse;
import com.soquay.modules.order.entity.Order;
import com.soquay.modules.order.entity.OrderItem;
import com.soquay.modules.order.enums.OrderPaymentMethod;
import com.soquay.modules.order.enums.OrderPaymentStatus;
import com.soquay.modules.order.enums.OrderSource;
import com.soquay.modules.order.enums.OrderStatus;
import com.soquay.modules.order.repository.OrderRepository;
import com.soquay.modules.product.entity.Product;
import com.soquay.modules.product.enums.ProductStatus;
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
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class OrderService {

    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final StoreService storeService;
    private final CodeSequenceService codeSequenceService;
    private final StockDeductionService stockDeductionService;

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> listOrders(
            Long ownerId,
            String keyword,
            OrderPaymentMethod paymentMethod,
            OrderSource orderSource,
            LocalDate fromDate,
            LocalDate toDate,
            int page,
            int size
    ) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Pageable pageable = PageRequest.of(
                Math.max(0, page),
                Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Direction.DESC, "orderedAt", "id")
        );

        Specification<Order> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("store").get("id"), store.getId()));

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("orderCode")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("customerName"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("customerPhone"), "")), pattern)
                ));
            }
            if (paymentMethod != null) {
                predicates.add(cb.equal(root.get("paymentMethod"), paymentMethod));
            }
            if (orderSource != null) {
                predicates.add(cb.equal(root.get("orderSource"), orderSource));
            }
            if (fromDate != null) {
                Instant start = fromDate.atStartOfDay(VIETNAM_ZONE).toInstant();
                predicates.add(cb.greaterThanOrEqualTo(root.get("orderedAt"), start));
            }
            if (toDate != null) {
                Instant endExclusive = toDate.plusDays(1).atStartOfDay(VIETNAM_ZONE).toInstant();
                predicates.add(cb.lessThan(root.get("orderedAt"), endExclusive));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<OrderResponse> resultPage = orderRepository.findAll(spec, pageable)
                .map(o -> toResponse(o, false));
        return PageResponse.from(resultPage);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrder(Long ownerId, Long orderId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Order order = orderRepository.findByIdWithItems(orderId)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND, ErrorCode.ORDER_NOT_FOUND, "Không tìm thấy đơn hàng"));
        if (!order.getStore().getId().equals(store.getId())) {
            throw new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không có quyền xem đơn hàng của cửa hàng khác");
        }
        return toResponse(order, true);
    }

    @Transactional(readOnly = true)
    public OrderSummaryResponse getSummary(Long ownerId) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        Instant startOfToday = LocalDate.now(VIETNAM_ZONE).atStartOfDay(VIETNAM_ZONE).toInstant();

        List<Order> todayOrders = orderRepository.findAllByStoreIdAndStatusAndOrderedAtGreaterThanEqual(
                store.getId(), OrderStatus.COMPLETED, startOfToday);
        List<Order> allOrders = orderRepository.findAllByStoreIdAndStatus(store.getId(), OrderStatus.COMPLETED);

        BigDecimal todayRevenue = BigDecimal.ZERO;
        BigDecimal todayCost = BigDecimal.ZERO;
        BigDecimal todayProfit = BigDecimal.ZERO;
        for (Order o : todayOrders) {
            todayRevenue = todayRevenue.add(o.getTotalAmount());
            todayCost = todayCost.add(o.getTotalCost());
            todayProfit = todayProfit.add(o.getGrossProfit());
        }

        BigDecimal totalRevenue = BigDecimal.ZERO;
        BigDecimal totalProfit = BigDecimal.ZERO;
        for (Order o : allOrders) {
            totalRevenue = totalRevenue.add(o.getTotalAmount());
            totalProfit = totalProfit.add(o.getGrossProfit());
        }

        return new OrderSummaryResponse(
                todayOrders.size(),
                todayRevenue.setScale(2, RoundingMode.HALF_UP),
                todayCost.setScale(2, RoundingMode.HALF_UP),
                todayProfit.setScale(2, RoundingMode.HALF_UP),
                allOrders.size(),
                totalRevenue.setScale(2, RoundingMode.HALF_UP),
                totalProfit.setScale(2, RoundingMode.HALF_UP)
        );
    }

    @Transactional(rollbackFor = Exception.class)
    public OrderResponse createPosOrder(Long ownerId, CreateOrderRequest request) {
        Store store = storeService.requireActiveStoreEntity(ownerId);
        User actor = userRepository.findById(ownerId)
                .orElseThrow(() -> new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, "Không tìm thấy người dùng"));

        Order created = createAndDeductOrder(
                store,
                actor,
                request.items(),
                request.discountAmount(),
                request.paymentMethod() != null ? request.paymentMethod() : OrderPaymentMethod.CASH,
                OrderSource.POS,
                request.customerName(),
                request.customerPhone(),
                request.note(),
                Instant.now(),
                "Bán hàng POS đơn"
        );
        return getOrder(ownerId, created.getId());
    }

    /**
     * Core atomic order creation used by both T08 (POS) and T07 (Common QR Confirmation):
     * 1) Validates products & freezes sellingPriceSnapshot from DB.
     * 2) Saves order & order_items to get orderId.
     * 3) Calls StockDeductionService to deduct DIRECT_SALE stock and MADE_TO_ORDER recipe ingredients atomically.
     * 4) Freezes unitCostSnapshot, lineCost, lineProfit, totalCost & grossProfit on the order.
     */
    @Transactional(propagation = Propagation.REQUIRED, rollbackFor = Exception.class)
    public Order createAndDeductOrder(
            Store store,
            User actor,
            List<OrderItemRequest> itemRequests,
            BigDecimal rawDiscount,
            OrderPaymentMethod paymentMethod,
            OrderSource orderSource,
            String customerName,
            String customerPhone,
            String note,
            Instant orderedAt,
            String deductionNotePrefix
    ) {
        if (itemRequests == null || itemRequests.isEmpty()) {
            throw new AppException(HttpStatus.BAD_REQUEST, ErrorCode.ORDER_EMPTY, "Đơn hàng phải có ít nhất một sản phẩm");
        }

        List<OrderItem> builtItems = new ArrayList<>();
        List<StockDeductionService.SoldProductLine> soldLines = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;

        long idx = 0;
        for (OrderItemRequest req : itemRequests) {
            Product product = productRepository.findByIdAndDeletedAtIsNullWithRelations(req.productId())
                    .orElseThrow(() -> new AppException(
                            HttpStatus.NOT_FOUND, ErrorCode.PRODUCT_NOT_FOUND, "Không tìm thấy sản phẩm trong đơn hàng"));
            if (!product.getStore().getId().equals(store.getId())) {
                throw new AppException(
                        HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Không được phép bán sản phẩm thuộc cửa hàng khác");
            }
            if (product.getStatus() != ProductStatus.ACTIVE) {
                throw new AppException(
                        HttpStatus.BAD_REQUEST,
                        ErrorCode.VALIDATION_ERROR,
                        "Sản phẩm '" + product.getName() + "' đang ngừng kinh doanh");
            }

            BigDecimal qty = req.quantity().setScale(AverageCostService.QUANTITY_SCALE, RoundingMode.HALF_UP);
            BigDecimal frozenSellingPrice = product.getSellingPrice().setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineTotal = frozenSellingPrice.multiply(qty).setScale(2, RoundingMode.HALF_UP);

            builtItems.add(OrderItem.builder()
                    .product(product)
                    .productSkuSnapshot(product.getSku())
                    .productNameSnapshot(product.getName())
                    .productTypeSnapshot(product.getProductType().name())
                    .unitNameSnapshot(product.getUnit().getName())
                    .quantity(qty)
                    .sellingPriceSnapshot(frozenSellingPrice)
                    .unitCostSnapshot(BigDecimal.ZERO)
                    .lineTotal(lineTotal)
                    .lineCost(BigDecimal.ZERO)
                    .lineProfit(lineTotal)
                    .build());

            soldLines.add(new StockDeductionService.SoldProductLine(idx, product, qty));
            subtotal = subtotal.add(lineTotal);
            idx++;
        }

        subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);
        BigDecimal discount = rawDiscount == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : rawDiscount.setScale(2, RoundingMode.HALF_UP);
        if (discount.compareTo(BigDecimal.ZERO) < 0) {
            throw new AppException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, "Giảm giá đơn hàng không được âm");
        }
        if (discount.compareTo(subtotal) > 0) {
            throw new AppException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, "Giảm giá không được lớn hơn tổng tiền hàng");
        }

        BigDecimal totalAmount = subtotal.subtract(discount).setScale(2, RoundingMode.HALF_UP);
        String orderCode = codeSequenceService.nextOrderCode(store.getId());
        Instant now = orderedAt != null ? orderedAt : Instant.now();

        Order order = Order.builder()
                .store(store)
                .orderCode(orderCode)
                .orderSource(orderSource)
                .customerName(trimToNull(customerName))
                .customerPhone(trimToNull(customerPhone))
                .subtotal(subtotal)
                .discountAmount(discount)
                .totalAmount(totalAmount)
                .totalCost(BigDecimal.ZERO)
                .grossProfit(totalAmount)
                .paymentMethod(paymentMethod)
                .paymentStatus(OrderPaymentStatus.PAID)
                .status(OrderStatus.COMPLETED)
                .note(trimToNull(note))
                .createdBy(actor)
                .orderedAt(now)
                .build();
        order.replaceItems(builtItems);
        order = orderRepository.saveAndFlush(order);

        // Atomically deduct DIRECT_SALE products and MADE_TO_ORDER recipe ingredients
        Map<Long, BigDecimal> exactCostByLine = stockDeductionService.deductForOrderProducts(
                store, actor, soldLines, order.getId(), orderCode, deductionNotePrefix, now);

        BigDecimal totalCost = BigDecimal.ZERO;
        List<OrderItem> savedItems = order.getItems();
        for (int i = 0; i < savedItems.size(); i++) {
            OrderItem item = savedItems.get(i);
            BigDecimal lineCostExact = exactCostByLine.getOrDefault((long) i, BigDecimal.ZERO);
            BigDecimal lineCostVnd = lineCostExact.setScale(2, RoundingMode.HALF_UP);
            BigDecimal unitCost = item.getQuantity().compareTo(BigDecimal.ZERO) > 0
                    ? lineCostExact.divide(item.getQuantity(), AverageCostService.COST_SCALE, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO.setScale(AverageCostService.COST_SCALE, RoundingMode.HALF_UP);

            item.setUnitCostSnapshot(unitCost);
            item.setLineCost(lineCostVnd);
            item.setLineProfit(item.getLineTotal().subtract(lineCostVnd).setScale(2, RoundingMode.HALF_UP));
            totalCost = totalCost.add(lineCostVnd);
        }

        order.setTotalCost(totalCost.setScale(2, RoundingMode.HALF_UP));
        order.setGrossProfit(order.getTotalAmount().subtract(order.getTotalCost()).setScale(2, RoundingMode.HALF_UP));
        return orderRepository.saveAndFlush(order);
    }

    public OrderResponse toResponse(Order order, boolean includeItems) {
        List<OrderItemResponse> itemResponses = includeItems
                ? order.getItems().stream().map(this::toItemResponse).toList()
                : null;
        return new OrderResponse(
                order.getId(),
                order.getStore().getId(),
                order.getOrderCode(),
                order.getOrderSource().name(),
                order.getCustomerName(),
                order.getCustomerPhone(),
                order.getSubtotal(),
                order.getDiscountAmount(),
                order.getTotalAmount(),
                order.getTotalCost(),
                order.getGrossProfit(),
                order.getPaymentMethod().name(),
                order.getPaymentStatus().name(),
                order.getStatus().name(),
                order.getItems().size(),
                order.getNote(),
                order.getCreatedBy().getId(),
                order.getCreatedBy().getFullName(),
                order.getOrderedAt(),
                order.getCreatedAt(),
                itemResponses
        );
    }

    private OrderItemResponse toItemResponse(OrderItem item) {
        return new OrderItemResponse(
                item.getId(),
                item.getProduct().getId(),
                item.getProductSkuSnapshot(),
                item.getProductNameSnapshot(),
                item.getProductTypeSnapshot(),
                item.getUnitNameSnapshot(),
                item.getQuantity(),
                item.getSellingPriceSnapshot(),
                item.getUnitCostSnapshot(),
                item.getLineTotal(),
                item.getLineCost(),
                item.getLineProfit()
        );
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
