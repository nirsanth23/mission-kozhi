package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.Department;

public interface DepartmentRepository extends JpaRepository<Department, Long> {
}
