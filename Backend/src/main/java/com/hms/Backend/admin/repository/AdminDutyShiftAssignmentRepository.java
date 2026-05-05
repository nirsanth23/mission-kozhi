package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.hms.Backend.admin.model.AdminDutyShiftAssignment;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

/**
 * This repository handles database operations for specific staff assignments 
 * (e.g., assigning 'Nurse-001' to a specific shift on a specific date).
 */
public interface AdminDutyShiftAssignmentRepository extends JpaRepository<AdminDutyShiftAssignment, Long> {
    
    @Modifying
    @Transactional
    @Query("DELETE FROM AdminDutyShiftAssignment a WHERE a.staffId LIKE 'N%'")
    void deleteLegacyNurseAssignments();
}
