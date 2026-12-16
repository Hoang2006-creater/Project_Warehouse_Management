package com.soquay.modules.unit.controller;

import com.soquay.common.dto.ApiResponse;
import com.soquay.modules.unit.dto.response.UnitResponse;
import com.soquay.modules.unit.enums.UnitType;
import com.soquay.modules.unit.service.UnitService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Units", description = "Danh sách đơn vị tính chuẩn")
@RestController
@RequestMapping("/api/v1/units")
@RequiredArgsConstructor
public class UnitController {

    private final UnitService unitService;

    @Operation(summary = "Lấy danh sách đơn vị tính đang hoạt động (có thể lọc theo unitType)")
    @GetMapping
    public ResponseEntity<ApiResponse<List<UnitResponse>>> getAll(
            @RequestParam(required = false) UnitType unitType
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Lấy danh sách đơn vị tính thành công",
                unitService.getAllActive(unitType)));
    }
}
