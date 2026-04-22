package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.hms.Backend.admin.model.AdminDutyShiftAssignment;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

public interface AdminDutyShiftAssignmentRepository extends JpaRepository<AdminDutyShiftAssignment, Long> {
    
    @Modifying
    @Transactional
    @Query("DELETE FROM AdminDutyShiftAssignment a WHERE a.staffId LIKE 'N%'")
    void deleteLegacyNurseAssignments();
}
