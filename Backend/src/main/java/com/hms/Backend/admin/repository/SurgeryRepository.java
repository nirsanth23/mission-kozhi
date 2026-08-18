package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.Surgery;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import jakarta.persistence.LockModeType;

@Repository
public interface SurgeryRepository extends JpaRepository<Surgery, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Surgery s WHERE s.id = :id")
    Optional<Surgery> findByIdWithPessimisticWrite(Long id);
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
