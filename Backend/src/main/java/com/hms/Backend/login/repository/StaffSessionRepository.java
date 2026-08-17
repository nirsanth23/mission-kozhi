package com.hms.Backend.login.repository;

import com.hms.Backend.login.model.StaffSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StaffSessionRepository extends JpaRepository<StaffSession, Long> {
    Optional<StaffSession> findByJti(String jti);
    void deleteByUserId(Long userId);
    void deleteByJti(String jti);
}
