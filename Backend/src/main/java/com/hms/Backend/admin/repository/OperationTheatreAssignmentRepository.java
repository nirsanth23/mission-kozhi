package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.OperationTheatreAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface OperationTheatreAssignmentRepository extends JpaRepository<OperationTheatreAssignment, Long> {

    List<OperationTheatreAssignment> findByAssignmentDate(LocalDate assignmentDate);

    List<OperationTheatreAssignment> findByStaffIdAndAssignmentDate(String staffId, LocalDate assignmentDate);

    List<OperationTheatreAssignment> findByOtIdAndAssignmentDate(Long otId, LocalDate assignmentDate);

    List<OperationTheatreAssignment> findByStaffType(String staffType);

    @Query("SELECT ota FROM OperationTheatreAssignment ota WHERE ota.assignmentDate = :assignmentDate AND ota.status = 'Active'")
    List<OperationTheatreAssignment> findActiveAssignmentsByDate(@Param("assignmentDate") LocalDate assignmentDate);

    @Query("SELECT ota FROM OperationTheatreAssignment ota WHERE ota.staffId = :staffId AND ota.assignmentDate >= :startDate AND ota.assignmentDate <= :endDate AND ota.status = 'Active'")
    List<OperationTheatreAssignment> findActiveAssignmentsByDateRange(
            @Param("staffId") String staffId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    List<OperationTheatreAssignment> findByStaffIdAndStatusOrderByAssignmentDateDesc(String staffId, String status);

    List<OperationTheatreAssignment> findByOtIdAndStatusOrderByAssignmentDateDesc(Long otId, String status);
}
