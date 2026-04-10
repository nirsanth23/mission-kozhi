package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.hms.Backend.admin.model.AdminDutyShiftAssignment;

public interface AdminDutyShiftAssignmentRepository extends JpaRepository<AdminDutyShiftAssignment, Long> {
}
