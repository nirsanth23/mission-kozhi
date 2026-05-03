package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.NurseRoomAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface NurseRoomAssignmentRepository extends JpaRepository<NurseRoomAssignment, Long> {

    @Query("SELECT nra FROM NurseRoomAssignment nra WHERE nra.nurseId = :nurseId AND nra.startDate <= :date AND (nra.endDate IS NULL OR nra.endDate >= :date) AND nra.status = 'Active'")
    List<NurseRoomAssignment> findByNurseIdOnDate(@Param("nurseId") String nurseId, @Param("date") LocalDate date);

    @Query("SELECT nra FROM NurseRoomAssignment nra WHERE nra.startDate <= :date AND (nra.endDate IS NULL OR nra.endDate >= :date) AND nra.status = 'Active'")
    List<NurseRoomAssignment> findActiveAssignmentsOnDate(@Param("date") LocalDate date);

    @Query("SELECT nra FROM NurseRoomAssignment nra WHERE nra.roomNumber = :roomNumber AND nra.startDate <= :date AND (nra.endDate IS NULL OR nra.endDate >= :date) AND nra.status = 'Active'")
    List<NurseRoomAssignment> findByRoomNumberOnDate(@Param("roomNumber") String roomNumber, @Param("date") LocalDate date);

    @Query("SELECT COUNT(nra) FROM NurseRoomAssignment nra WHERE nra.roomNumber = :roomNumber AND nra.startDate <= :date AND (nra.endDate IS NULL OR nra.endDate >= :date) AND nra.status = 'Active'")
    Long countActiveAssignmentsForRoom(@Param("roomNumber") String roomNumber, @Param("date") LocalDate date);

    @Query("SELECT nra FROM NurseRoomAssignment nra WHERE nra.wardUnit = :wardUnit AND nra.startDate <= :date AND (nra.endDate IS NULL OR nra.endDate >= :date) AND nra.status = 'Active'")
    List<NurseRoomAssignment> findByWardUnitOnDate(@Param("wardUnit") String wardUnit, @Param("date") LocalDate date);

    List<NurseRoomAssignment> findByNurseIdAndStatusOrderByStartDateDesc(String nurseId, String status);

    List<NurseRoomAssignment> findByNurseIdAndEndDateBefore(String nurseId, LocalDate date);
    List<NurseRoomAssignment> findByNurseIdAndStartDateAfter(String nurseId, LocalDate date);

    // Strict Date Filtering
    List<NurseRoomAssignment> findByNurseIdAndAssignmentDate(String nurseId, LocalDate date);
    List<NurseRoomAssignment> findByNurseIdAndAssignmentDateAndShiftLabel(String nurseId, LocalDate date, String shiftLabel);
    List<NurseRoomAssignment> findByAssignmentDateAndShiftLabel(LocalDate date, String shiftLabel);
    List<NurseRoomAssignment> findByNurseIdAndAssignmentDateBefore(String nurseId, LocalDate date);
    List<NurseRoomAssignment> findByNurseIdAndAssignmentDateAfter(String nurseId, LocalDate date);
}
