package com.hms.Backend.login.repository;

import com.hms.Backend.login.model.TrustedDevice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface TrustedDeviceRepository extends JpaRepository<TrustedDevice, Long> {

    Optional<TrustedDevice> findByDeviceToken(String deviceToken);

    List<TrustedDevice> findByUserId(Long userId);

    void deleteByIdAndUserId(Long id, Long userId);
}
