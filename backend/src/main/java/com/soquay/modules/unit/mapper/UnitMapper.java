package com.soquay.modules.unit.mapper;

import com.soquay.modules.unit.dto.response.UnitResponse;
import com.soquay.modules.unit.entity.Unit;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface UnitMapper {
    UnitResponse toResponse(Unit unit);
}
