package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.InpatientHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InpatientHistoryRepository extends JpaRepository<InpatientHistory, Long> {
    List<InpatientHistory> findByPatientIdOrderByActionDateDesc(String patientId);
    List<InpatientHistory> findByPatientIdOrderByActionDateAsc(String patientId);
    List<InpatientHistory> findByVisitId(Long visitId);
    List<InpatientHistory> findAllByOrderByActionDateDesc();
}
