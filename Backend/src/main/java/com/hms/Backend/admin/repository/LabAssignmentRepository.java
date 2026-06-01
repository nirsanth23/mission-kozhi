package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.LabAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface LabAssignmentRepository extends JpaRepository<LabAssignment, Long> {

    List<LabAssignment> findByAssignmentDate(LocalDate assignmentDate);

    List<LabAssignment> findByStaffIdAndAssignmentDate(String staffId, LocalDate assignmentDate);

    List<LabAssignment> findByLabIdAndAssignmentDate(Long labId, LocalDate assignmentDate);

    List<LabAssignment> findByStaffType(String staffType);

    @Query("SELECT la FROM LabAssignment la WHERE la.assignmentDate = :assignmentDate AND la.status = 'Active'")
    List<LabAssignment> findActiveAssignmentsByDate(@Param("assignmentDate") LocalDate assignmentDate);

    @Query("SELECT la FROM LabAssignment la WHERE la.staffId = :staffId AND la.assignmentDate >= :startDate AND la.assignmentDate <= :endDate AND la.status = 'Active'")
    List<LabAssignment> findActiveAssignmentsByDateRange(
            @Param("staffId") String staffId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    List<LabAssignment> findByStaffIdAndStatusOrderByAssignmentDateDesc(String staffId, String status);

    List<LabAssignment> findByLabIdAndStatusOrderByAssignmentDateDesc(Long labId, String status);
}
