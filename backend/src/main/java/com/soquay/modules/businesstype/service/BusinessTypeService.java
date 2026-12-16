package com.soquay.modules.businesstype.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.modules.businesstype.dto.response.BusinessTypeResponse;
import com.soquay.modules.businesstype.dto.response.SuggestedCategoryResponse;
import com.soquay.modules.businesstype.entity.BusinessType;
import com.soquay.modules.businesstype.enums.BusinessTypeStatus;
import com.soquay.modules.businesstype.mapper.BusinessTypeMapper;
import com.soquay.modules.businesstype.repository.BusinessTypeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BusinessTypeService {

    private final BusinessTypeRepository businessTypeRepository;
    private final BusinessTypeMapper businessTypeMapper;
    private final SuggestedCategoryCatalog suggestedCategoryCatalog;

    public List<BusinessTypeResponse> getAllActive() {
        return businessTypeRepository.findAllByStatusOrderBySortOrderAscIdAsc(BusinessTypeStatus.ACTIVE)
                .stream()
                .map(businessTypeMapper::toResponse)
                .toList();
    }

    public BusinessTypeResponse getById(Long id) {
        return businessTypeMapper.toResponse(findEntityById(id));
    }

    public List<SuggestedCategoryResponse> getSuggestedCategories(Long businessTypeId) {
        BusinessType businessType = findEntityById(businessTypeId);
        return suggestedCategoryCatalog.getSuggestionsForCode(businessType.getCode());
    }

    public BusinessType findEntityById(Long id) {
        return businessTypeRepository.findById(id)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.BUSINESS_TYPE_NOT_FOUND,
                        "Không tìm thấy loại hình kinh doanh"));
    }
}
