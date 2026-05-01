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

    List<NurseRoomAssignment> findByNurseIdAndAssignmentDate(String nurseId, LocalDate assignmentDate);
    List<NurseRoomAssignment> findByNurseIdAndAssignmentDateBefore(String nurseId, LocalDate date);
    List<NurseRoomAssignment> findByNurseIdAndAssignmentDateAfter(String nurseId, LocalDate date);

    List<NurseRoomAssignment> findByAssignmentDateAndStatus(LocalDate assignmentDate, String status);

    List<NurseRoomAssignment> findByRoomNumberAndAssignmentDate(String roomNumber, LocalDate assignmentDate);

    @Query("SELECT nra FROM NurseRoomAssignment nra WHERE nra.nurseId = :nurseId AND nra.assignmentDate >= :startDate AND nra.assignmentDate <= :endDate AND nra.status = 'Active'")
    List<NurseRoomAssignment> findActiveAssignmentsByDateRange(
            @Param("nurseId") String nurseId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    @Query("SELECT COUNT(nra) FROM NurseRoomAssignment nra WHERE nra.roomNumber = :roomNumber AND nra.assignmentDate = :assignmentDate AND nra.status = 'Active'")
    Long countActiveAssignmentsForRoom(
            @Param("roomNumber") String roomNumber,
            @Param("assignmentDate") LocalDate assignmentDate
    );

    List<NurseRoomAssignment> findByWardUnitAndAssignmentDate(String wardUnit, LocalDate assignmentDate);

    List<NurseRoomAssignment> findByNurseIdAndStatusOrderByAssignmentDateDesc(String nurseId, String status);
}
