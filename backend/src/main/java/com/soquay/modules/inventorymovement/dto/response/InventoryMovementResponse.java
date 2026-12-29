package com.soquay.modules.inventorymovement.dto.response;

import java.math.BigDecimal;
import java.time.Instant;

public record InventoryMovementResponse(
        Long id,
        Long storeId,
        Long inventoryId,
        String itemType,
        String itemCode,
        String itemName,
        String unitName,
        String unitSymbol,
        String movementType,
        BigDecimal quantityBefore,
        BigDecimal quantityChange,
        BigDecimal quantityAfter,
        BigDecimal costBefore,
        BigDecimal costAfter,
        String referenceType,
        Long referenceId,
        String referenceCode,
        String note,
        Long createdById,
        String createdByName,
        Instant createdAt
) {
}
