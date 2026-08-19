package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.ConsultationRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ConsultationRoomRepository extends JpaRepository<ConsultationRoom, Long> {
    Optional<ConsultationRoom> findByRoomNumber(String roomNumber);
    boolean existsByRoomNumber(String roomNumber);
    Optional<ConsultationRoom> findByDoctorId(String doctorId);
    java.util.List<ConsultationRoom> findByDepartmentId(Long departmentId);
}
