package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.dto.DoctorReferralDto;
import com.hms.Backend.doctor.dto.DoctorVisitDetailsDto;
import com.hms.Backend.doctor.dto.DoctorVisitLabRequestItemDto;
import com.hms.Backend.doctor.dto.DoctorVisitLabRequestSummaryDto;
import com.hms.Backend.doctor.dto.DoctorVisitNoteAttachmentCreateDto;
import com.hms.Backend.doctor.dto.DoctorVisitNoteAttachmentDto;
import com.hms.Backend.doctor.dto.DoctorVisitNoteDto;
import com.hms.Backend.doctor.dto.DoctorVisitPrescriptionItemDto;
import com.hms.Backend.doctor.dto.DoctorVisitPrescriptionSummaryDto;
import com.hms.Backend.doctor.model.DoctorConsultation;
import com.hms.Backend.doctor.model.DoctorLabRequest;
import com.hms.Backend.doctor.model.DoctorPrescription;
import com.hms.Backend.doctor.model.DoctorReferral;
import com.hms.Backend.doctor.model.DoctorVisitNote;
import com.hms.Backend.doctor.model.DoctorVisitNoteAttachment;
import com.hms.Backend.doctor.model.PatientVisit;
import com.hms.Backend.doctor.repository.DoctorConsultationRepository;
import com.hms.Backend.doctor.repository.DoctorLabRequestRepository;
import com.hms.Backend.doctor.repository.DoctorPrescriptionRepository;
import com.hms.Backend.doctor.repository.DoctorReferralRepository;
import com.hms.Backend.doctor.repository.DoctorVisitNoteRepository;
import com.hms.Backend.doctor.repository.DoctorVisitNoteAttachmentRepository;
import com.hms.Backend.doctor.repository.PatientVisitRepository;
import com.hms.Backend.doctor.repository.InpatientHistoryRepository;
import com.hms.Backend.doctor.model.DoctorInpatient;
import com.hms.Backend.doctor.model.DischargedPatient;
import com.hms.Backend.doctor.model.InpatientHistory;
import com.hms.Backend.doctor.repository.DoctorInpatientRepository;
import com.hms.Backend.doctor.repository.DischargedPatientRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

// Manages the overarching history and status of a patient's visits and consultations.
@Service
@RequiredArgsConstructor
public class PatientVisitService {

    private final PatientVisitRepository patientVisitRepository;
    private final DoctorConsultationRepository doctorConsultationRepository;
    private final DoctorVisitNoteRepository doctorVisitNoteRepository;
    private final DoctorPrescriptionRepository doctorPrescriptionRepository;
    private final DoctorLabRequestRepository doctorLabRequestRepository;
    private final DoctorReferralRepository doctorReferralRepository;
    private final DoctorVisitNoteAttachmentRepository doctorVisitNoteAttachmentRepository;
    private final InpatientHistoryRepository inpatientHistoryRepository;
    private final DoctorInpatientRepository doctorInpatientRepository;
    private final DischargedPatientRepository dischargedPatientRepository;

    // Creates a basic patient visit record (useful for generic or system-generated visits)
    @Transactional
    public PatientVisit createVisit(String patientCode, String doctorCode, String visitType, String notes) {
        PatientVisit visit = new PatientVisit(patientCode, doctorCode, visitType, notes);
        return patientVisitRepository.save(visit);
    }

    // Initializes a new consultation session for a doctor and patient. 
    // It prevents duplicates by returning an existing pending session if one is already open.
    @Transactional
    public PatientVisit createConsultationVisit(String patientCode, String doctorCode, String visitType) {
        String normalizedPatientCode = normalizeRequired(patientCode, "patientCode is required");
        String normalizedDoctorCode = normalizeRequired(doctorCode, "doctorCode is required");

        PatientVisit existingPendingVisit = patientVisitRepository
            .findOngoingConsultationVisits(normalizedPatientCode, normalizedDoctorCode)
            .stream()
            .findFirst()
            .orElse(null);
        if (existingPendingVisit != null) {
            return existingPendingVisit;
        }

        PatientVisit visit = new PatientVisit();
        visit.setPatientCode(normalizedPatientCode);
        visit.setDoctorCode(normalizedDoctorCode);
        visit.setVisitType(visitType != null && !visitType.trim().isEmpty() ? visitType : "consultation");
        visit.setStatus("ongoing");
        visit.setNotes(null);

        return patientVisitRepository.save(visit);
    }

    // Completes the consultation by updating the final diagnosis and marking the visit as completed.
    // It also saves a dedicated consultation record for the doctor's specific notes.
    @Transactional
    public PatientVisit saveConsultation(Long visitId, String diagnosis, String status) {
        PatientVisit visit = getVisitOrThrow(visitId);
        String normalizedDiagnosis = normalizeNullable(diagnosis);
        String normalizedStatus = normalizeNullable(status);

        visit.setNotes(normalizedDiagnosis);
        visit.setStatus(normalizedStatus == null ? "completed" : normalizedStatus.toLowerCase());
        visit.setVisitDate(LocalDateTime.now());

        DoctorConsultation consultation = doctorConsultationRepository.findByVisitId(visitId)
            .orElseGet(DoctorConsultation::new);
        consultation.setVisitId(visitId);
        consultation.setPatientCode(visit.getPatientCode());
        consultation.setDoctorCode(visit.getDoctorCode());
        consultation.setDiagnosis(normalizedDiagnosis);
        doctorConsultationRepository.save(consultation);

        return patientVisitRepository.save(visit);
    }

    // Attaches additional observations, remarks, or files (like images/documents) to a specific patient visit
    @Transactional
    public DoctorVisitNote addVisitNote(Long visitId, String noteText, List<DoctorVisitNoteAttachmentCreateDto> attachments) {
        PatientVisit visit = getVisitOrThrow(visitId);
        String normalizedNote = normalizeNullable(noteText);
        List<DoctorVisitNoteAttachmentCreateDto> attachmentList = attachments == null ? Collections.emptyList() : attachments;

        if (normalizedNote == null && attachmentList.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "noteText or attachments are required");
        }

        DoctorVisitNote visitNote = new DoctorVisitNote();
        visitNote.setVisitId(visitId);
        visitNote.setPatientCode(visit.getPatientCode());
        visitNote.setDoctorCode(visit.getDoctorCode());
        visitNote.setNoteText(normalizedNote == null ? "" : normalizedNote);

        DoctorVisitNote savedNote = doctorVisitNoteRepository.save(visitNote);

        for (DoctorVisitNoteAttachmentCreateDto attachmentCreateDto : attachmentList) {
            if (attachmentCreateDto == null) {
                continue;
            }
            String fileName = normalizeRequired(attachmentCreateDto.getFileName(), "attachment fileName is required");
            String fileDataUrl = normalizeRequired(attachmentCreateDto.getFileDataUrl(), "attachment fileDataUrl is required");

            DoctorVisitNoteAttachment attachment = new DoctorVisitNoteAttachment();
            attachment.setNote(savedNote);
            attachment.setFileName(fileName);
            attachment.setFileType(normalizeNullable(attachmentCreateDto.getFileType()));
            attachment.setFileDataUrl(fileDataUrl);
            doctorVisitNoteAttachmentRepository.save(attachment);
        }

        return savedNote;
    }

    // A helper method to quickly fetch a visit by its ID and throw an error if it doesn't exist
    @Transactional(readOnly = true)
    public PatientVisit getVisitOrThrow(Long visitId) {
        if (visitId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "visitId is required");
        }

        return patientVisitRepository.findById(visitId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Visit not found"));
    }

    @Transactional(readOnly = true)
    // Retrieves a complete list of visit details from the system
    public DoctorVisitDetailsDto getVisitDetails(Long visitId) {
        PatientVisit visit = getVisitOrThrow(visitId);

        DoctorVisitDetailsDto detailsDto = new DoctorVisitDetailsDto();
        detailsDto.setVisit(visit);

        String diagnosis = doctorConsultationRepository.findByVisitId(visitId)
            .map(DoctorConsultation::getDiagnosis)
            .orElse(visit.getNotes());
        detailsDto.setDiagnosis(diagnosis);

        List<DoctorVisitNoteDto> notes = doctorVisitNoteRepository.findByVisitIdOrderByCreatedAtDesc(visitId)
            .stream()
            .map(note -> {
                DoctorVisitNoteDto noteDto = new DoctorVisitNoteDto();
                noteDto.setId(note.getId());
                noteDto.setNoteText(note.getNoteText());
                noteDto.setCreatedAt(note.getCreatedAt());
                noteDto.setAttachments(doctorVisitNoteAttachmentRepository.findByNoteIdOrderByCreatedAtAsc(note.getId())
                    .stream()
                    .map(this::toNoteAttachmentDto)
                    .toList());
                return noteDto;
            })
            .toList();
        detailsDto.setNotes(notes);

        List<DoctorVisitPrescriptionSummaryDto> prescriptions = doctorPrescriptionRepository.findByVisitIdOrderBySentToPharmacyAtDesc(visitId)
            .stream()
            .map(this::toPrescriptionSummary)
            .toList();
        detailsDto.setPrescriptions(prescriptions);

        List<DoctorVisitLabRequestSummaryDto> requestedTests = doctorLabRequestRepository.findByVisitIdOrderBySentToLabAtDesc(visitId)
            .stream()
            .map(this::toLabRequestSummary)
            .toList();
        detailsDto.setRequestedTests(requestedTests);

        List<DoctorReferralDto> referrals = doctorReferralRepository.findByVisitIdOrderByCreatedAtDesc(visitId)
            .stream()
            .map(this::toReferralDto)
            .toList();
        detailsDto.setReferrals(referrals);

        detailsDto.setInpatientHistory(inpatientHistoryRepository.findByVisitId(visitId));

        return detailsDto;
    }

    @Transactional(readOnly = true)
    // Retrieves a complete list of patient visits from the system
    public List<PatientVisit> getPatientVisits(String patientCode) {
        return patientVisitRepository.findByPatientCodeOrderByVisitDateDesc(patientCode);
    }

    @Transactional(readOnly = true)
    // Retrieves a complete list of doctor visits from the system
    public List<PatientVisit> getDoctorVisits(String doctorCode) {
        return patientVisitRepository.findByDoctorCodeOrderByVisitDateDesc(doctorCode);
    }

    @Transactional(readOnly = true)
    // Retrieves a complete list of patient doctor visits from the system
    public List<PatientVisit> getPatientDoctorVisits(String patientCode, String doctorCode) {
        return patientVisitRepository.findByPatientCodeAndDoctorCodeOrderByVisitDateDesc(patientCode, doctorCode);
    }

    private String normalizeNullable(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String normalizeRequired(String value, String message) {
        String normalized = normalizeNullable(value);
        if (normalized == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        }
        return normalized;
    }

    private DoctorVisitPrescriptionSummaryDto toPrescriptionSummary(DoctorPrescription prescription) {
        DoctorVisitPrescriptionSummaryDto dto = new DoctorVisitPrescriptionSummaryDto();
        dto.setId(prescription.getId());
        dto.setStatus(prescription.getStatus());
        dto.setNotes(prescription.getNotes());
        dto.setPriority(prescription.getPriority());
        dto.setCreatedAt(prescription.getSentToPharmacyAt());
        dto.setItemCount(prescription.getItems() == null ? 0 : prescription.getItems().size());
        dto.setItems(prescription.getItems() == null ? new ArrayList<>() : prescription.getItems().stream().map(item -> {
            DoctorVisitPrescriptionItemDto itemDto = new DoctorVisitPrescriptionItemDto();
            itemDto.setMedicineCode(item.getMedicineCode());
            itemDto.setMedicineName(item.getMedicineName());
            itemDto.setQuantity(item.getQuantity());
            itemDto.setMealTime(item.getMealTime());
            itemDto.setMorningDose(item.getMorningDose());
            itemDto.setAfternoonDose(item.getAfternoonDose());
            itemDto.setNightDose(item.getNightDose());
            itemDto.setSpecialInstructions(item.getSpecialInstructions());
            return itemDto;
        }).toList());
        return dto;
    }

    private DoctorVisitLabRequestSummaryDto toLabRequestSummary(DoctorLabRequest request) {
        DoctorVisitLabRequestSummaryDto dto = new DoctorVisitLabRequestSummaryDto();
        dto.setId(request.getId());
        dto.setStatus(request.getStatus());
        dto.setNotes(request.getNotes());
        dto.setCreatedAt(request.getSentToLabAt());
        dto.setItemCount(request.getItems() == null ? 0 : request.getItems().size());
        dto.setItems(request.getItems() == null ? new ArrayList<>() : request.getItems().stream().map(item -> {
            DoctorVisitLabRequestItemDto itemDto = new DoctorVisitLabRequestItemDto();
            itemDto.setTestCode(item.getTestCode());
            itemDto.setTestName(item.getTestName());
            itemDto.setRequestedBefore(item.getRequestedBefore());
            itemDto.setSpecification(item.getSpecification());
            itemDto.setEmergency(item.getEmergency());
            itemDto.setStatus(item.getStatus());
            return itemDto;
        }).toList());
        return dto;
    }

    private DoctorVisitNoteAttachmentDto toNoteAttachmentDto(DoctorVisitNoteAttachment attachment) {
        DoctorVisitNoteAttachmentDto dto = new DoctorVisitNoteAttachmentDto();
        dto.setId(attachment.getId());
        dto.setFileName(attachment.getFileName());
        dto.setFileType(attachment.getFileType());
        dto.setFileDataUrl(attachment.getFileDataUrl());
        return dto;
    }

    private DoctorReferralDto toReferralDto(DoctorReferral referral) {
        DoctorReferralDto dto = new DoctorReferralDto();
        dto.setId(referral.getId());
        dto.setPatientCode(referral.getPatientCode());
        dto.setPatientName(referral.getPatientName());
        dto.setReferredByDoctorCode(referral.getReferredByDoctorCode());
        dto.setReferredByDoctorName(referral.getReferredByDoctorName());
        dto.setReferredToDoctorCode(referral.getReferredToDoctorCode());
        dto.setReferredToDoctorName(referral.getReferredToDoctorName());
        dto.setVisitId(referral.getVisitId());
        dto.setNotes(referral.getNotes());
        dto.setStatus(referral.getStatus());
        dto.setSeenByReceiver(referral.getSeenByReceiver());
        dto.setSeenAt(referral.getSeenAt());
        dto.setCreatedAt(referral.getCreatedAt());
        return dto;
    }

    @Transactional
    public void cancelVisit(Long visitId) {
        PatientVisit visit = patientVisitRepository.findById(visitId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Visit not found"));

        if (!"ongoing".equalsIgnoreCase(visit.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only ongoing consultations can be cancelled");
        }

        // 1. Delete prescriptions linked to this visit
        List<DoctorPrescription> prescriptions = doctorPrescriptionRepository.findByVisitIdOrderBySentToPharmacyAtDesc(visitId);
        doctorPrescriptionRepository.deleteAll(prescriptions);

        // 2. Delete lab requests linked to this visit
        List<DoctorLabRequest> labRequests = doctorLabRequestRepository.findByVisitIdOrderBySentToLabAtDesc(visitId);
        doctorLabRequestRepository.deleteAll(labRequests);

        // 3. Delete referrals linked to this visit
        List<DoctorReferral> referrals = doctorReferralRepository.findByVisitIdOrderByCreatedAtDesc(visitId);
        doctorReferralRepository.deleteAll(referrals);

        // 4. Revert InpatientHistory actions (ADMITTED, MOVED, DISCHARGED)
        List<InpatientHistory> historyList = inpatientHistoryRepository.findByVisitId(visitId);
        for (InpatientHistory h : historyList) {
            String patientId = h.getPatientId();
            if ("ADMITTED".equalsIgnoreCase(h.getActionType())) {
                // If newly admitted, delete the active DoctorInpatient row
                doctorInpatientRepository.findFirstByPatientIdAndStatusOrderByIdDesc(patientId, "In Ward")
                    .ifPresent(doctorInpatientRepository::delete);
            } else if ("MOVED".equalsIgnoreCase(h.getActionType())) {
                // If moved, revert the ward/bed to previous values
                doctorInpatientRepository.findFirstByPatientIdAndStatusOrderByIdDesc(patientId, "In Ward")
                    .ifPresent(admission -> {
                        admission.setWard(h.getPreviousWard());
                        admission.setBed(h.getPreviousBed());
                        doctorInpatientRepository.save(admission);
                    });
            } else if ("DISCHARGED".equalsIgnoreCase(h.getActionType())) {
                // If discharged, move DischargedPatient back to DoctorInpatient and delete DischargedPatient
                List<DischargedPatient> dischargedList = dischargedPatientRepository.findByPatientId(patientId);
                if (!dischargedList.isEmpty()) {
                    // Revert the latest discharge
                    DischargedPatient dp = dischargedList.get(dischargedList.size() - 1);
                    
                    DoctorInpatient restInpatient = new DoctorInpatient();
                    restInpatient.setPatientId(dp.getPatientId());
                    restInpatient.setPatientName(dp.getPatientName());
                    restInpatient.setWard(dp.getWard());
                    restInpatient.setBed(dp.getBed());
                    restInpatient.setDiagnosis(dp.getDiagnosis());
                    restInpatient.setAdmissionDate(dp.getAdmissionDate());
                    restInpatient.setDoctorId(dp.getDoctorId());
                    restInpatient.setDoctorName(dp.getDoctorName());
                    restInpatient.setStatus("In Ward");
                    
                    doctorInpatientRepository.save(restInpatient);
                    dischargedPatientRepository.delete(dp);
                }
            }
        }
        inpatientHistoryRepository.deleteAll(historyList);

        // 5. Delete notes and attachments
        List<DoctorVisitNote> notes = doctorVisitNoteRepository.findByVisitIdOrderByCreatedAtDesc(visitId);
        for (DoctorVisitNote note : notes) {
            List<DoctorVisitNoteAttachment> attachments = doctorVisitNoteAttachmentRepository.findByNoteIdOrderByCreatedAtAsc(note.getId());
            doctorVisitNoteAttachmentRepository.deleteAll(attachments);
        }
        doctorVisitNoteRepository.deleteAll(notes);

        // 6. Delete doctor consultations
        doctorConsultationRepository.findByVisitId(visitId).ifPresent(doctorConsultationRepository::delete);

        // 7. Delete the PatientVisit record
        patientVisitRepository.delete(visit);
    }
}
