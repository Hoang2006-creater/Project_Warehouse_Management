package com.soquay.modules.unit.repository;

import com.soquay.modules.unit.entity.Unit;
import com.soquay.modules.unit.enums.UnitStatus;
import com.soquay.modules.unit.enums.UnitType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UnitRepository extends JpaRepository<Unit, Long> {

    List<Unit> findAllByStatusOrderByIdAsc(UnitStatus status);

    List<Unit> findAllByStatusAndUnitTypeOrderByIdAsc(UnitStatus status, UnitType unitType);
}
