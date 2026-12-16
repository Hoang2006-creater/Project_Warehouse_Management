package com.soquay.modules.unit.service;

import com.soquay.common.constant.ErrorCode;
import com.soquay.common.exception.AppException;
import com.soquay.modules.unit.dto.response.UnitResponse;
import com.soquay.modules.unit.entity.Unit;
import com.soquay.modules.unit.enums.UnitStatus;
import com.soquay.modules.unit.enums.UnitType;
import com.soquay.modules.unit.mapper.UnitMapper;
import com.soquay.modules.unit.repository.UnitRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UnitService {

    private final UnitRepository unitRepository;
    private final UnitMapper unitMapper;

    public List<UnitResponse> getAllActive(UnitType unitType) {
        List<Unit> units = (unitType != null)
                ? unitRepository.findAllByStatusAndUnitTypeOrderByIdAsc(UnitStatus.ACTIVE, unitType)
                : unitRepository.findAllByStatusOrderByIdAsc(UnitStatus.ACTIVE);
        return units.stream().map(unitMapper::toResponse).toList();
    }

    public Unit findEntityById(Long id) {
        return unitRepository.findById(id)
                .filter(u -> u.getStatus() == UnitStatus.ACTIVE)
                .orElseThrow(() -> new AppException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.UNIT_NOT_FOUND,
                        "Không tìm thấy đơn vị tính"));
    }
}
