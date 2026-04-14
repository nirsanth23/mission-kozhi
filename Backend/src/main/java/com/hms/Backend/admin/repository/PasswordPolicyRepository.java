package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.PasswordPolicy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PasswordPolicyRepository extends JpaRepository<PasswordPolicy, Long> {
    List<PasswordPolicy> findByActive(boolean active);
}
