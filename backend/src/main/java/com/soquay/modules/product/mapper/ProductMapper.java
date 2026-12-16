package com.soquay.modules.product.mapper;

import com.soquay.modules.product.dto.response.ProductResponse;
import com.soquay.modules.product.entity.Product;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface ProductMapper {

    @Mapping(target = "storeId", source = "store.id")
    @Mapping(target = "categoryId", source = "category.id")
    @Mapping(target = "categoryName", source = "category.name")
    @Mapping(target = "unitId", source = "unit.id")
    @Mapping(target = "unitCode", source = "unit.code")
    @Mapping(target = "unitName", source = "unit.name")
    @Mapping(target = "unitSymbol", source = "unit.symbol")
    ProductResponse toResponse(Product product);
}
