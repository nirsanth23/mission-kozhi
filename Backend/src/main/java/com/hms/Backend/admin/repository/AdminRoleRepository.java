package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminRole;

public interface AdminRoleRepository extends JpaRepository<AdminRole, Long> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
