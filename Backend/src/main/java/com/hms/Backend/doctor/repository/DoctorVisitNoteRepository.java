package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DoctorVisitNote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DoctorVisitNoteRepository extends JpaRepository<DoctorVisitNote, Long> {

    List<DoctorVisitNote> findByVisitIdOrderByCreatedAtDesc(Long visitId);
}
