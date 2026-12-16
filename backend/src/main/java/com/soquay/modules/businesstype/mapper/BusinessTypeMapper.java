package com.soquay.modules.businesstype.mapper;

import com.soquay.modules.businesstype.dto.response.BusinessTypeResponse;
import com.soquay.modules.businesstype.entity.BusinessType;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface BusinessTypeMapper {
    BusinessTypeResponse toResponse(BusinessType businessType);
}
