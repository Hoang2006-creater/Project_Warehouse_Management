package com.soquay.modules.store.mapper;

import com.soquay.modules.businesstype.mapper.BusinessTypeMapper;
import com.soquay.modules.store.dto.response.StoreResponse;
import com.soquay.modules.store.entity.Store;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring", uses = {BusinessTypeMapper.class})
public interface StoreMapper {

    @Mapping(target = "ownerId", source = "owner.id")
    StoreResponse toResponse(Store store);
}
