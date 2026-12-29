package com.soquay.modules.inventorymovement.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.common.dto.PageResponse;
import com.soquay.modules.inventory.enums.InventoryItemType;
import com.soquay.modules.inventorymovement.dto.response.InventoryMovementResponse;
import com.soquay.modules.inventorymovement.enums.MovementType;
import com.soquay.modules.inventorymovement.service.InventoryMovementService;
import com.soquay.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@Tag(name = "Inventory Movements", description = "Lịch sử biến động tồn kho (bất biến)")
@RestController
@RequestMapping("/api/v1/inventory-movements")
@RequiredArgsConstructor
public class InventoryMovementController {

    private final InventoryMovementService movementService;

    @Operation(summary = "Danh sách lịch sử biến động tồn kho có tìm kiếm và lọc")
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<InventoryMovementResponse>>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) InventoryItemType itemType,
            @RequestParam(required = false) MovementType movementType,
            @RequestParam(required = false) Long inventoryId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy lịch sử biến động kho thành công",
                movementService.listMovements(principal.getId(), inventoryId, q, itemType, movementType, fromDate, toDate, page, size)));
    }

    @Operation(summary = "Chi tiết một dòng lịch sử biến động kho")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<InventoryMovementResponse>> getById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy chi tiết biến động kho thành công",
                movementService.getMovement(principal.getId(), id)));
    }
}
