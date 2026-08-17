package com.hms.Backend.login.repository;

import com.hms.Backend.login.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByResetPasswordToken(String token);
    List<User> findByLockedUntilAfter(java.time.LocalDateTime now);
    List<User> findByLockedUntilAfterOrMfaLockedUntilAfter(java.time.LocalDateTime now1, java.time.LocalDateTime now2);
}