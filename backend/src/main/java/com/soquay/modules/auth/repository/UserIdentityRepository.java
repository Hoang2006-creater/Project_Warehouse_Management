package com.soquay.modules.auth.repository;

import com.soquay.modules.auth.entity.UserIdentity;
import com.soquay.modules.auth.enums.AuthProvider;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserIdentityRepository extends JpaRepository<UserIdentity, Long> {

    @Query("SELECT ui FROM UserIdentity ui JOIN FETCH ui.user WHERE ui.provider = :provider AND ui.providerUserId = :providerUserId")
    Optional<UserIdentity> findByProviderAndProviderUserIdWithUser(
            @Param("provider") AuthProvider provider,
            @Param("providerUserId") String providerUserId
    );

    boolean existsByUserIdAndProvider(Long userId, AuthProvider provider);

    Optional<UserIdentity> findByUserIdAndProvider(Long userId, AuthProvider provider);
}
