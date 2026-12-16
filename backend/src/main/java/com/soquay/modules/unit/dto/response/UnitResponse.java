package com.soquay.modules.unit.dto.response;

public record UnitResponse(
        Long id,
        String code,
        String name,
        String symbol,
        String unitType,
        String status
) {
}
