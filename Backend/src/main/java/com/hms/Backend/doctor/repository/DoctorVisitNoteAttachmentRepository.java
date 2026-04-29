package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DoctorVisitNoteAttachment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DoctorVisitNoteAttachmentRepository extends JpaRepository<DoctorVisitNoteAttachment, Long> {

    List<DoctorVisitNoteAttachment> findByNoteIdOrderByCreatedAtAsc(Long noteId);
}
