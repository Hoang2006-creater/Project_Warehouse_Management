package com.soquay.modules.inventory.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.common.dto.PageResponse;
import com.soquay.modules.inventory.dto.request.UnitConversionRequest;
import com.soquay.modules.inventory.dto.response.InventoryResponse;
import com.soquay.modules.inventory.dto.response.InventorySummaryResponse;
import com.soquay.modules.inventory.dto.response.UnitConversionResponse;
import com.soquay.modules.inventory.enums.InventoryItemType;
import com.soquay.modules.inventory.enums.StockLevelStatus;
import com.soquay.modules.inventory.service.InventoryService;
import com.soquay.modules.inventory.service.UnitConversionService;
import com.soquay.modules.inventorymovement.dto.response.InventoryMovementResponse;
import com.soquay.modules.inventorymovement.enums.MovementType;
import com.soquay.modules.inventorymovement.service.InventoryMovementService;
import com.soquay.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@Tag(name = "Inventory", description = "Tổng quan tồn kho, giá vốn bình quân và cảnh báo tồn tối thiểu")
@RestController
@RequestMapping("/api/v1/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;
    private final InventoryMovementService movementService;
    private final UnitConversionService unitConversionService;

    @Operation(summary = "Danh sách tồn kho hiện tại (sản phẩm bán trực tiếp & nguyên liệu)")
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<InventoryResponse>>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) InventoryItemType itemType,
            @RequestParam(required = false) StockLevelStatus stockStatus,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "updatedAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách tồn kho thành công",
                inventoryService.listInventory(principal.getId(), q, itemType, stockStatus, page, size, sortBy, sortDir)));
    }

    @Operation(summary = "Tổng hợp 4 chỉ số KPI tồn kho của cửa hàng")
    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<InventorySummaryResponse>> summary(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy tổng quan tồn kho thành công",
                inventoryService.getSummary(principal.getId())));
    }

    @Operation(summary = "Danh sách mặt hàng sắp hết hoặc hết hàng theo ngưỡng tồn tối thiểu")
    @GetMapping("/low-stock")
    public ResponseEntity<ApiResponse<List<InventoryResponse>>> lowStock(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "20") int limit
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách hàng sắp hết thành công",
                inventoryService.getLowStockItems(principal.getId(), limit)));
    }

    @Operation(summary = "Lịch sử biến động kho của cửa hàng (alias của /api/v1/inventory-movements)")
    @GetMapping("/movements")
    public ResponseEntity<ApiResponse<PageResponse<InventoryMovementResponse>>> listAllMovements(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) InventoryItemType itemType,
            @RequestParam(required = false) MovementType movementType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy lịch sử biến động tồn kho thành công",
                movementService.listMovements(principal.getId(), null, q, itemType, movementType, fromDate, toDate, page, size)));
    }

    @Operation(summary = "Danh sách quy đổi đơn vị tùy chỉnh của cửa hàng (VD: 1 Hộp = 1000 ml, 1 Thùng = 24 Chai)")
    @GetMapping("/unit-conversions")
    public ResponseEntity<ApiResponse<List<UnitConversionResponse>>> listUnitConversions(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách quy đổi đơn vị thành công",
                unitConversionService.listStoreConversions(principal.getId())));
    }

    @Operation(summary = "Tạo hoặc cập nhật quy đổi đơn vị nhập kho cho một nguyên liệu hoặc sản phẩm bán trực tiếp")
    @PostMapping("/unit-conversions")
    public ResponseEntity<ApiResponse<UnitConversionResponse>> upsertUnitConversion(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UnitConversionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(
                "Lưu quy đổi đơn vị thành công",
                unitConversionService.upsertConversion(principal.getId(), request)));
    }

    @Operation(summary = "Xóa một cấu hình quy đổi đơn vị tùy chỉnh")
    @DeleteMapping("/unit-conversions/{conversionId}")
    public ResponseEntity<ApiResponse<Void>> deleteUnitConversion(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long conversionId
    ) {
        unitConversionService.deleteConversion(principal.getId(), conversionId);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa cấu hình quy đổi đơn vị", null));
    }

    @Operation(summary = "Chi tiết một bản ghi tồn kho theo ID")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<InventoryResponse>> getById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy chi tiết tồn kho thành công",
                inventoryService.getInventoryById(principal.getId(), id)));
    }

    @Operation(summary = "Lịch sử biến động của một bản ghi tồn kho cụ thể")
    @GetMapping("/{id}/movements")
    public ResponseEntity<ApiResponse<PageResponse<InventoryMovementResponse>>> getMovementsByInventory(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestParam(required = false) MovementType movementType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy lịch sử biến động tồn kho thành công",
                movementService.listMovements(principal.getId(), id, null, null, movementType, fromDate, toDate, page, size)));
    }
}
