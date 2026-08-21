package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.Department;

import java.util.Optional;

public interface DepartmentRepository extends JpaRepository<Department, Long> {
    Optional<Department> findTopByOrderByIdDesc();
    Optional<Department> findByName(String name);
}
