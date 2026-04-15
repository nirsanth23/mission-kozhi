package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseDailyNote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NurseDailyNoteRepository extends JpaRepository<NurseDailyNote, Long> {
    List<NurseDailyNote> findAllByOrderByCreatedAtDesc();
    List<NurseDailyNote> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<NurseDailyNote> findByNurseIdOrderByCreatedAtDesc(String nurseId);
}
