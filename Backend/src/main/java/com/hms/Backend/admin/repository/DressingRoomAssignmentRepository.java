package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.DressingRoomAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface DressingRoomAssignmentRepository extends JpaRepository<DressingRoomAssignment, Long> {

    List<DressingRoomAssignment> findByAssignmentDate(LocalDate assignmentDate);

    List<DressingRoomAssignment> findByNurseIdAndAssignmentDate(String nurseId, LocalDate assignmentDate);

    List<DressingRoomAssignment> findByRoomIdAndAssignmentDate(Long roomId, LocalDate assignmentDate);

    @Query("SELECT dra FROM DressingRoomAssignment dra WHERE dra.assignmentDate = :assignmentDate AND dra.status = 'Active'")
    List<DressingRoomAssignment> findActiveAssignmentsByDate(@Param("assignmentDate") LocalDate assignmentDate);

    @Query("SELECT COUNT(dra) FROM DressingRoomAssignment dra WHERE dra.roomId = :roomId AND dra.assignmentDate = :assignmentDate AND dra.status = 'Active'")
    Long countNursesAssignedToRoom(
            @Param("roomId") Long roomId,
            @Param("assignmentDate") LocalDate assignmentDate
    );

    List<DressingRoomAssignment> findByNurseIdAndStatusOrderByAssignmentDateDesc(String nurseId, String status);

    List<DressingRoomAssignment> findByRoomIdAndStatusOrderByAssignmentDateDesc(Long roomId, String status);
}
