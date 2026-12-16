package com.soquay.modules.businesstype.repository;

import com.soquay.modules.businesstype.entity.BusinessType;
import com.soquay.modules.businesstype.enums.BusinessTypeStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BusinessTypeRepository extends JpaRepository<BusinessType, Long> {

    List<BusinessType> findAllByStatusOrderBySortOrderAscIdAsc(BusinessTypeStatus status);

    Optional<BusinessType> findByCode(String code);
}
