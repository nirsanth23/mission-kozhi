package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DressingRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface DressingRequestRepository extends JpaRepository<DressingRequest, Long> {
    List<DressingRequest> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<DressingRequest> findByDoctorIdOrderByCreatedAtDesc(String doctorId);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("SELECT d FROM DressingRequest d WHERE d.id = :id")
    java.util.Optional<DressingRequest> findByIdWithLock(@org.springframework.data.repository.query.Param("id") Long id);


    @org.springframework.data.jpa.repository.Query("SELECT d FROM DressingRequest d WHERE " +
           "(d.dressingRoomName = :roomName OR CONCAT('Room ', d.dressingRoomNumber) = :roomName OR CONCAT('Dressing Room ', d.dressingRoomNumber) = :roomName OR CAST(d.dressingRoomNumber AS string) = :roomName) " +
           "AND d.status IN :statuses " +
           "AND d.patientId NOT IN (SELECT i.patientId FROM Inpatient i WHERE i.status = 'ADMITTED') " +
           "ORDER BY d.createdAt DESC")
    List<DressingRequest> findOutpatientRequestsByRoomAndStatuses(
            @org.springframework.data.repository.query.Param("roomName") String roomName,
            @org.springframework.data.repository.query.Param("statuses") List<String> statuses);
}
