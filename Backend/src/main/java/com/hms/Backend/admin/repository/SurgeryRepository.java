package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.Surgery;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface SurgeryRepository extends JpaRepository<Surgery, Long> {
    List<Surgery> findBySurgeryDate(LocalDate surgeryDate);
    List<Surgery> findByOtRoomAndSurgeryDate(String otRoom, LocalDate surgeryDate);
    List<Surgery> findByOtRoom(String otRoom);
    List<Surgery> findByDoctorNameContainingIgnoreCase(String doctorName);
    List<Surgery> findByDoctorIdOrderBySurgeryDateDesc(String doctorId);
    List<Surgery> findByPatientIdOrderBySurgeryDateDesc(String patientId);
    List<Surgery> findByPatientId(String patientId);
    List<Surgery> findByPatientIdContainingIgnoreCaseOrPatientNameContainingIgnoreCase(String patientId, String patientName);
    List<Surgery> findByStatusOrderBySurgeryDateDesc(String status);
}
