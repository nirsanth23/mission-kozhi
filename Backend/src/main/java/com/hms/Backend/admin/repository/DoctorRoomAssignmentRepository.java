package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.DoctorRoomAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface DoctorRoomAssignmentRepository extends JpaRepository<DoctorRoomAssignment, Long> {

    @Query("SELECT d FROM DoctorRoomAssignment d WHERE d.assignmentDate = :date AND d.status = 'Active'")
    List<DoctorRoomAssignment> findActiveAssignmentsOnDate(@Param("date") LocalDate date);

    @Query("SELECT d FROM DoctorRoomAssignment d WHERE d.doctorId = :doctorId AND d.assignmentDate = :date AND d.status = 'Active'")
    List<DoctorRoomAssignment> findByDoctorIdOnDate(@Param("doctorId") String doctorId, @Param("date") LocalDate date);

    List<DoctorRoomAssignment> findByDoctorIdAndStatusOrderByAssignmentDateDesc(String doctorId, String status);
}
