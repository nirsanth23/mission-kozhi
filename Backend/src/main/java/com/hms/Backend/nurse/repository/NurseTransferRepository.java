package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseTransfer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface NurseTransferRepository extends JpaRepository<NurseTransfer, Long> {
    List<NurseTransfer> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<NurseTransfer> findByTransferredByOrderByCreatedAtDesc(String nurseId);
}
