package com.soquay.modules.store.repository;

import com.soquay.modules.store.entity.CodeSequence;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CodeSequenceRepository extends JpaRepository<CodeSequence, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT cs FROM CodeSequence cs WHERE cs.storeId = :storeId AND cs.seqKey = :seqKey")
    Optional<CodeSequence> findByStoreIdAndSeqKeyForUpdate(
            @Param("storeId") Long storeId,
            @Param("seqKey") String seqKey
    );
}
