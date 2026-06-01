package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.OutpatientRoomAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface OutpatientRoomAssignmentRepository extends JpaRepository<OutpatientRoomAssignment, Long> {

    List<OutpatientRoomAssignment> findByAssignmentDate(LocalDate assignmentDate);

    List<OutpatientRoomAssignment> findByNurseIdAndAssignmentDate(String nurseId, LocalDate assignmentDate);
    List<OutpatientRoomAssignment> findByNurseIdAndAssignmentDateBefore(String nurseId, LocalDate date);
    List<OutpatientRoomAssignment> findByNurseIdAndAssignmentDateAfter(String nurseId, LocalDate date);

    List<OutpatientRoomAssignment> findByDoctorIdAndAssignmentDate(String doctorId, LocalDate assignmentDate);

    List<OutpatientRoomAssignment> findByRoomIdAndAssignmentDate(Long roomId, LocalDate assignmentDate);

    @Query("SELECT ora FROM OutpatientRoomAssignment ora WHERE ora.assignmentDate = :assignmentDate AND ora.status = 'Active'")
    List<OutpatientRoomAssignment> findActiveAssignmentsByDate(@Param("assignmentDate") LocalDate assignmentDate);

    @Query("SELECT COUNT(ora) FROM OutpatientRoomAssignment ora WHERE ora.roomId = :roomId AND ora.assignmentDate = :assignmentDate AND ora.status = 'Active'")
    Long countActiveAssignmentsForRoom(
            @Param("roomId") Long roomId,
            @Param("assignmentDate") LocalDate assignmentDate
    );

    List<OutpatientRoomAssignment> findByNurseIdAndStatusOrderByAssignmentDateDesc(String nurseId, String status);

    List<OutpatientRoomAssignment> findByDoctorIdAndStatusOrderByAssignmentDateDesc(String doctorId, String status);
}
