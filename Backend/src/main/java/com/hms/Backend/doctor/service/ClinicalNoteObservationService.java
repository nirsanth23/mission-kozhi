package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.dto.ClinicalNoteObservationRequestDto;
import com.hms.Backend.doctor.dto.ClinicalNoteAttachmentDto;
import com.hms.Backend.doctor.model.ClinicalNoteAttachment;
import com.hms.Backend.doctor.model.ClinicalNoteObservation;
import com.hms.Backend.doctor.repository.ClinicalNoteObservationRepository;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

@Service
public class ClinicalNoteObservationService {

    @Autowired
    private ClinicalNoteObservationRepository clinicalNoteObservationRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Transactional
    public ClinicalNoteObservation addClinicalNote(String patientCode, ClinicalNoteObservationRequestDto requestDto) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String doctorId = (auth != null) ? auth.getName().trim() : "UNKNOWN";
        String doctorName = "Unknown Doctor";
        
        Optional<Doctor> doctorOpt = doctorRepository.findByDoctorId(doctorId);
        if (doctorOpt.isPresent()) {
            doctorName = doctorOpt.get().getName();
        }

        ClinicalNoteObservation note = new ClinicalNoteObservation();
        note.setPatientCode(patientCode);
        note.setDoctorId(doctorId);
        note.setDoctorName(doctorName);
        note.setNoteText(requestDto.getNotes());

        if (requestDto.getAttachments() != null) {
            for (ClinicalNoteAttachmentDto attDto : requestDto.getAttachments()) {
                ClinicalNoteAttachment attachment = new ClinicalNoteAttachment();
                attachment.setFileName(attDto.getFileName());
                attachment.setFileType(attDto.getFileType());
                attachment.setFileData(attDto.getFileData());
                attachment.setClinicalNote(note);
                note.getAttachments().add(attachment);
            }
        }

        return clinicalNoteObservationRepository.save(note);
    }
}
