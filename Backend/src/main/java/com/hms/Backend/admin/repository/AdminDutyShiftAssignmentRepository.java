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

    @Query("SELECT DISTINCT a.shift FROM AdminDutyShiftAssignment a WHERE a.dutyDate = :date AND a.shift.unit.unitName LIKE CONCAT(:wardCode, '%')")
    java.util.List<com.hms.Backend.admin.model.AdminDutyScheduleShift> findShiftsByWardAndDate(@org.springframework.data.repository.query.Param("wardCode") String wardCode, @org.springframework.data.repository.query.Param("date") java.time.LocalDate date);

    @Query("SELECT a FROM AdminDutyShiftAssignment a WHERE a.dutyDate = :date AND a.shift.id = :shiftId AND a.shift.unit.unitName LIKE CONCAT(:wardCode, '%')")
    java.util.List<AdminDutyShiftAssignment> findCandidatesForWardAndShift(@org.springframework.data.repository.query.Param("date") java.time.LocalDate date, @org.springframework.data.repository.query.Param("shiftId") Long shiftId, @org.springframework.data.repository.query.Param("wardCode") String wardCode);

    @Query("SELECT a FROM AdminDutyShiftAssignment a WHERE a.dutyDate = :date AND a.shift.id = :shiftId")
    java.util.List<AdminDutyShiftAssignment> findByDateAndShift(@org.springframework.data.repository.query.Param("date") java.time.LocalDate date, @org.springframework.data.repository.query.Param("shiftId") Long shiftId);

    @Query("SELECT a FROM AdminDutyShiftAssignment a WHERE a.dutyDate = :date")
    java.util.List<AdminDutyShiftAssignment> findByDutyDate(@org.springframework.data.repository.query.Param("date") java.time.LocalDate date);

    @Query("SELECT a FROM AdminDutyShiftAssignment a WHERE a.staffId = :staffId AND a.dutyDate = :date")
    java.util.List<AdminDutyShiftAssignment> findByStaffIdAndDutyDate(@org.springframework.data.repository.query.Param("staffId") String staffId, @org.springframework.data.repository.query.Param("date") java.time.LocalDate date);

    @Query("SELECT a FROM AdminDutyShiftAssignment a WHERE a.staffId = :staffId AND a.dutyDate < :date")
    java.util.List<AdminDutyShiftAssignment> findByStaffIdAndDutyDateBefore(@org.springframework.data.repository.query.Param("staffId") String staffId, @org.springframework.data.repository.query.Param("date") java.time.LocalDate date);

    @Query("SELECT a FROM AdminDutyShiftAssignment a WHERE a.staffId = :staffId AND a.dutyDate > :date")
    java.util.List<AdminDutyShiftAssignment> findByStaffIdAndDutyDateAfter(@org.springframework.data.repository.query.Param("staffId") String staffId, @org.springframework.data.repository.query.Param("date") java.time.LocalDate date);
}

