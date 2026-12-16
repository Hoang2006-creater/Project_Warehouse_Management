package com.soquay.modules.category.mapper;

import com.soquay.modules.category.dto.response.CategoryResponse;
import com.soquay.modules.category.entity.Category;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface CategoryMapper {

    @Mapping(target = "storeId", source = "category.store.id")
    @Mapping(target = "productCount", source = "productCount")
    CategoryResponse toResponse(Category category, long productCount);
}
