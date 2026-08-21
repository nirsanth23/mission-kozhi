package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.dto.PatientTimelineDto;
import com.hms.Backend.doctor.dto.ClinicalNoteAttachmentDto;
import com.hms.Backend.doctor.dto.PatientVisitDetailedTimelineDto;
import com.hms.Backend.doctor.dto.PrescriptionItemDto;
import com.hms.Backend.doctor.dto.LabRequestItemDto;
import com.hms.Backend.doctor.model.*;
import com.hms.Backend.doctor.repository.*;
import com.hms.Backend.admin.repository.SurgeryRepository;
import com.hms.Backend.admin.model.Surgery;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PatientTimelineService {

    private final PatientVisitRepository visitRepository;
    private final DoctorReferralRepository referralRepository;
    private final ClinicalNoteObservationRepository clinicalNoteObservationRepository;
    private final PatientAllergyRepository patientAllergyRepository;
    private final InpatientHistoryRepository inpatientHistoryRepository;
    private final DoctorPrescriptionRepository prescriptionRepository;
    private final DoctorLabRequestRepository labRequestRepository;
    private final DischargedPatientRepository dischargedPatientRepository;
    private final DoctorInpatientRepository activeInpatientRepository;
    private final DressingRequestRepository dressingRequestRepository;
    private final SurgeryRepository surgeryRepository;

    public List<PatientTimelineDto> getPatientTimeline(String patientCode) {
        List<PatientTimelineDto> timeline = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

        // 1. Visits (Consultations / Follow ups)
        List<PatientVisit> visits = visitRepository.findByPatientCodeOrderByVisitDateDesc(patientCode);
        for (PatientVisit v : visits) {
            if (v.getStatus() != null && ("pending".equalsIgnoreCase(v.getStatus().trim()) || "ongoing".equalsIgnoreCase(v.getStatus().trim()))) {
                continue;
            }
            PatientTimelineDto dto = new PatientTimelineDto();
            // "new consultation" or "follow up"
            dto.setEventType(v.getVisitType() != null ? v.getVisitType().toLowerCase() : "consultation");
            dto.setTimestamp(v.getCreatedAt());
            dto.setDescription(v.getNotes() != null ? v.getNotes() : "Consultation");
            dto.setStatus(v.getStatus());
            dto.setReferenceId(String.valueOf(v.getVisitId()));
            timeline.add(dto);
        }

        // 2. Referrals
        List<DoctorReferral> referrals = referralRepository.findByPatientCodeOrderByCreatedAtDesc(patientCode);
        for (DoctorReferral r : referrals) {
            PatientTimelineDto dto = new PatientTimelineDto();
            dto.setEventType("referral");
            dto.setTimestamp(r.getCreatedAt());
            dto.setDescription("Referred to " + r.getReferredToDoctorName() + " by " + r.getReferredByDoctorName());
            dto.setStatus(r.getStatus());
            dto.setReferenceId(String.valueOf(r.getId()));
            timeline.add(dto);
        }

        // 3. Inpatient History
        List<InpatientHistory> history = inpatientHistoryRepository.findByPatientIdOrderByActionDateDesc(patientCode);
        for (InpatientHistory h : history) {
            // If it belongs to a visit, it will be shown inside that visit's details page
            if (h.getVisitId() != null) continue;
            
            PatientTimelineDto dto = new PatientTimelineDto();
            String action = h.getActionType();
            if ("ADMITTED".equalsIgnoreCase(action)) {
                dto.setEventType("admitted");
            } else if ("MOVED".equalsIgnoreCase(action)) {
                dto.setEventType("moved to another ward");
            } else if ("DISCHARGED".equalsIgnoreCase(action)) {
                dto.setEventType("discharged");
            } else {
                dto.setEventType(action.toLowerCase());
            }
            dto.setTimestamp(h.getActionDate());
            dto.setDescription(h.getDescription());
            dto.setStatus("completed");
            dto.setReferenceId(String.valueOf(h.getId()));
            timeline.add(dto);
        }

        // 4. Tests and Prescriptions while admitted -> "Checking in"
        // Determine admission windows
        List<AdmissionWindow> windows = new ArrayList<>();
        
        List<DischargedPatient> discharged = dischargedPatientRepository.findByPatientId(patientCode);
        for (DischargedPatient dp : discharged) {
            try {
                LocalDateTime start = LocalDateTime.parse(dp.getAdmissionDate(), formatter);
                LocalDateTime end = LocalDateTime.parse(dp.getDischargeDate(), formatter);
                windows.add(new AdmissionWindow(start, end));
            } catch (Exception e) {}
        }
        
        // Active admissions (discharge is null/future)
        activeInpatientRepository.findFirstByPatientIdAndStatusOrderByIdDesc(patientCode, "In Ward").ifPresent(ip -> {
            try {
                LocalDateTime start = LocalDateTime.parse(ip.getAdmissionDate(), formatter);
                windows.add(new AdmissionWindow(start, LocalDateTime.MAX));
            } catch (Exception e) {}
        });

        // Prescriptions (without visitId)
        List<DoctorPrescription> prescriptions = prescriptionRepository.findByPatientCodeOrderBySentToPharmacyAtDesc(patientCode);
        for (DoctorPrescription p : prescriptions) {
            if (p.getVisitId() != null) continue; // Will be inside visit details
            if (p.getSentToPharmacyAt() != null) {
                PatientTimelineDto dto = new PatientTimelineDto();
                dto.setEventType("prescription");
                dto.setTimestamp(p.getSentToPharmacyAt());
                dto.setDescription("Prescription sent to pharmacy");
                dto.setStatus(p.getStatus());
                dto.setReferenceId(String.valueOf(p.getId()));
                timeline.add(dto);
            }
        }

        // Lab Requests (without visitId)
        List<DoctorLabRequest> labRequests = labRequestRepository.findByPatientCodeOrderBySentToLabAtDesc(patientCode);
        for (DoctorLabRequest r : labRequests) {
            if (r.getVisitId() != null) continue; // Will be inside visit details
            if (r.getSentToLabAt() != null) {
                PatientTimelineDto dto = new PatientTimelineDto();
                dto.setEventType("lab request");
                dto.setTimestamp(r.getSentToLabAt());
                dto.setDescription("Lab tests requested");
                dto.setStatus(r.getStatus());
                dto.setReferenceId(String.valueOf(r.getId()));
                timeline.add(dto);
            }
        }

        // 5. Dressing Requests
        List<DressingRequest> dressingRequests = dressingRequestRepository.findByPatientIdOrderByCreatedAtDesc(patientCode);
        for (DressingRequest dr : dressingRequests) {
            PatientTimelineDto dto = new PatientTimelineDto();
            dto.setEventType("dressing request");
            dto.setTimestamp(dr.getCreatedAt());
            dto.setDescription("Dressing order: " + dr.getDressingType() + " (" + dr.getFrequency() + ")");
            dto.setStatus(dr.getStatus());
            dto.setReferenceId(String.valueOf(dr.getId()));
            timeline.add(dto);
        }

        // 6. Surgeries
        List<Surgery> surgeries = surgeryRepository.findByPatientIdOrderBySurgeryDateDesc(patientCode);
        for (Surgery sg : surgeries) {
            // Scheduled Event
            PatientTimelineDto dto = new PatientTimelineDto();
            dto.setEventType("surgery schedule");
            dto.setTimestamp(sg.getCreatedAt() != null ? sg.getCreatedAt() : LocalDateTime.of(sg.getSurgeryDate(), sg.getStartTime()));
            dto.setDescription("Surgery scheduled: " + sg.getProcedureName() + " (Room " + sg.getOtRoom() + ")");
            dto.setStatus(sg.getStatus());
            dto.setReferenceId(String.valueOf(sg.getId()));
            timeline.add(dto);

            // Start Event
            if (sg.getActualStartTime() != null) {
                PatientTimelineDto startDto = new PatientTimelineDto();
                startDto.setEventType("surgery started");
                startDto.setTimestamp(sg.getActualStartTime());
                startDto.setDescription("Surgery started: " + sg.getProcedureName());
                startDto.setStatus("In Progress");
                startDto.setReferenceId(String.valueOf(sg.getId()) + "_start");
                timeline.add(startDto);
            }

            // Complete Event
            if (sg.getActualEndTime() != null) {
                PatientTimelineDto endDto = new PatientTimelineDto();
                endDto.setEventType("surgery completed");
                endDto.setTimestamp(sg.getActualEndTime());
                endDto.setDescription("Surgery completed: " + sg.getProcedureName() + 
                    (sg.getTotalDuration() != null ? " (Duration: " + sg.getTotalDuration() + ")" : ""));
                endDto.setStatus("Completed");
                endDto.setReferenceId(String.valueOf(sg.getId()) + "_end");
                timeline.add(endDto);
            }
        }

        // 10. Medical Notes
        List<ClinicalNoteObservation> medicalNotes = clinicalNoteObservationRepository.findByPatientCode(patientCode);
        for (ClinicalNoteObservation note : medicalNotes) {
            PatientTimelineDto dto = new PatientTimelineDto();
            dto.setEventType("medical note");
            dto.setTimestamp(note.getCreatedAt());
            dto.setDescription("Medical note added by " + note.getDoctorName());
            timeline.add(dto);
        }

        // 11. Allergies
        List<PatientAllergy> allergies = patientAllergyRepository.findByPatientId(patientCode);
        for (PatientAllergy allergy : allergies) {
            PatientTimelineDto dto = new PatientTimelineDto();
            dto.setEventType("allergy");
            dto.setTimestamp(allergy.getCreatedAt());
            dto.setDescription("Allergy recorded by " + allergy.getDoctorName());
            timeline.add(dto);
        }

        Collections.sort(timeline);
        return timeline;
    }

    public List<PatientVisitDetailedTimelineDto> getDetailedPatientTimeline(String patientCode) {
        List<PatientVisitDetailedTimelineDto> timeline = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

        // 2. Referrals
        List<DoctorReferral> referrals = referralRepository.findByPatientCodeOrderByCreatedAtDesc(patientCode);
        for (DoctorReferral r : referrals) {
            PatientVisitDetailedTimelineDto dto = new PatientVisitDetailedTimelineDto();
            dto.setEventType("referral");
            dto.setTimestamp(r.getCreatedAt());
            dto.setDescription("Referred to " + r.getReferredToDoctorName() + " by " + r.getReferredByDoctorName());
            dto.setStatus(r.getStatus());
            dto.setReferenceId(String.valueOf(r.getId()));
            dto.setReferredByDoctorName(r.getReferredByDoctorName());
            dto.setReferredToDoctorName(r.getReferredToDoctorName());
            dto.setReferralNotes(r.getNotes());
            timeline.add(dto);
        }

        // 3. Inpatient History
        List<InpatientHistory> history = inpatientHistoryRepository.findByPatientIdOrderByActionDateDesc(patientCode);
        for (InpatientHistory h : history) {
            PatientVisitDetailedTimelineDto dto = new PatientVisitDetailedTimelineDto();
            String action = h.getActionType();
            if ("ADMITTED".equalsIgnoreCase(action)) {
                dto.setEventType("admitted");
            } else if ("MOVED".equalsIgnoreCase(action)) {
                dto.setEventType("moved to another ward");
            } else if ("DISCHARGED".equalsIgnoreCase(action)) {
                dto.setEventType("discharged");
            } else {
                dto.setEventType(action.toLowerCase());
            }
            dto.setTimestamp(h.getActionDate());
            dto.setDescription(h.getDescription());
            dto.setStatus("completed");
            dto.setReferenceId(String.valueOf(h.getId()));
            dto.setPreviousWard(h.getPreviousWard());
            dto.setPreviousBed(h.getPreviousBed());
            dto.setAdmitDoctorName(h.getAdmitDoctorName());
            dto.setDischargeDoctorName(h.getDischargeDoctorName());
            timeline.add(dto);
        }

        // 4. Prescriptions (without visitId) - with full item details
        List<DoctorPrescription> prescriptions = prescriptionRepository.findByPatientCodeOrderBySentToPharmacyAtDesc(patientCode);
        for (DoctorPrescription p : prescriptions) {
            if (p.getSentToPharmacyAt() != null) {
                PatientVisitDetailedTimelineDto dto = new PatientVisitDetailedTimelineDto();
                dto.setEventType("prescription");
                dto.setTimestamp(p.getSentToPharmacyAt());
                dto.setDescription("Prescription sent to pharmacy");
                dto.setStatus(p.getStatus());
                dto.setReferenceId(String.valueOf(p.getId()));
                dto.setPrescriptionDoctorName(p.getDoctorName());
                dto.setPrescriptionPriority(p.getPriority());
                dto.setPrescriptionNotes(p.getNotes());
                dto.setPrescriptionItems(
                    p.getItems().stream().map(item -> {
                        PrescriptionItemDto itemDto = new PrescriptionItemDto();
                        itemDto.setMedicineName(item.getMedicineName());
                        itemDto.setQuantity(item.getQuantity());
                        itemDto.setMealTime(item.getMealTime());
                        itemDto.setMorningDose(item.getMorningDose());
                        itemDto.setAfternoonDose(item.getAfternoonDose());
                        itemDto.setNightDose(item.getNightDose());
                        itemDto.setDuration(item.getDuration());
                        itemDto.setSpecialInstructions(item.getSpecialInstructions());
                        return itemDto;
                    }).collect(Collectors.toList())
                );
                timeline.add(dto);
            }
        }

        // 5. Lab Requests (without visitId) - with full item details
        List<DoctorLabRequest> labRequests = labRequestRepository.findByPatientCodeOrderBySentToLabAtDesc(patientCode);
        for (DoctorLabRequest r : labRequests) {
            if (r.getSentToLabAt() != null) {
                PatientVisitDetailedTimelineDto dto = new PatientVisitDetailedTimelineDto();
                dto.setEventType("lab request");
                dto.setTimestamp(r.getSentToLabAt());
                dto.setDescription("Lab tests requested");
                dto.setStatus(r.getStatus());
                dto.setReferenceId(String.valueOf(r.getId()));
                dto.setLabDoctorName(r.getDoctorName());
                dto.setLabNotes(r.getNotes());
                dto.setLabRequestItems(
                    r.getItems().stream().map(item -> {
                        LabRequestItemDto itemDto = new LabRequestItemDto();
                        itemDto.setTestName(item.getTestName());
                        itemDto.setTestCode(item.getTestCode());
                        itemDto.setStatus(item.getStatus());
                        itemDto.setEmergency(item.getEmergency());
                        itemDto.setSpecification(item.getSpecification());
                        itemDto.setResultValue(item.getResultValue());
                        itemDto.setResultType(item.getResultType());
                        return itemDto;
                    }).collect(Collectors.toList())
                );
                timeline.add(dto);
            }
        }

        // 6. Dressing Requests - with full details
        List<DressingRequest> dressingRequests = dressingRequestRepository.findByPatientIdOrderByCreatedAtDesc(patientCode);
        for (DressingRequest dr : dressingRequests) {
            PatientVisitDetailedTimelineDto dto = new PatientVisitDetailedTimelineDto();
            dto.setEventType("dressing request");
            dto.setTimestamp(dr.getCreatedAt());
            dto.setDescription("Dressing order: " + dr.getDressingType() + " (" + dr.getFrequency() + ")");
            dto.setStatus(dr.getStatus());
            dto.setReferenceId(String.valueOf(dr.getId()));
            dto.setDressingType(dr.getDressingType());
            dto.setDressingFrequency(dr.getFrequency());
            dto.setDressingInstructions(dr.getInstructions());
            dto.setDressingDiagnosis(dr.getDiagnosis());
            dto.setDressingDoctorName(dr.getDoctorName());
            dto.setDressingRoomName(dr.getDressingRoomName());
            timeline.add(dto);
        }

        // 7. Surgeries - with full details
        List<Surgery> surgeries = surgeryRepository.findByPatientIdOrderBySurgeryDateDesc(patientCode);
        for (Surgery sg : surgeries) {
            // Scheduled Event
            PatientVisitDetailedTimelineDto dto = new PatientVisitDetailedTimelineDto();
            dto.setEventType("surgery schedule");
            dto.setTimestamp(sg.getCreatedAt() != null ? sg.getCreatedAt() : LocalDateTime.of(sg.getSurgeryDate(), sg.getStartTime()));
            dto.setDescription("Surgery scheduled: " + sg.getProcedureName() + " (Room " + sg.getOtRoom() + ")");
            dto.setStatus(sg.getStatus());
            dto.setReferenceId(String.valueOf(sg.getId()));
            dto.setSurgeryDate(sg.getSurgeryDate());
            dto.setSurgeryStartTime(sg.getStartTime());
            dto.setSurgeryEndTime(sg.getEndTime());
            dto.setProcedureName(sg.getProcedureName());
            dto.setCasePriority(sg.getCasePriority());
            dto.setOtRoom(sg.getOtRoom());
            dto.setPrimaryDiagnosis(sg.getPrimaryDiagnosis());
            dto.setPreOpInstructions(sg.getPreOpInstructions());
            dto.setSurgeryDoctorName(sg.getDoctorName());
            timeline.add(dto);

            // Start Event
            if (sg.getActualStartTime() != null) {
                PatientVisitDetailedTimelineDto startDto = new PatientVisitDetailedTimelineDto();
                startDto.setEventType("surgery started");
                startDto.setTimestamp(sg.getActualStartTime());
                startDto.setDescription("Surgery started: " + sg.getProcedureName());
                startDto.setStatus("In Progress");
                startDto.setReferenceId(String.valueOf(sg.getId()) + "_start");
                startDto.setProcedureName(sg.getProcedureName());
                startDto.setOtRoom(sg.getOtRoom());
                startDto.setSurgeryDoctorName(sg.getDoctorName());
                timeline.add(startDto);
            }

            // Complete Event
            if (sg.getActualEndTime() != null) {
                PatientVisitDetailedTimelineDto endDto = new PatientVisitDetailedTimelineDto();
                endDto.setEventType("surgery completed");
                endDto.setTimestamp(sg.getActualEndTime());
                endDto.setDescription("Surgery completed: " + sg.getProcedureName() + 
                    (sg.getTotalDuration() != null ? " (Duration: " + sg.getTotalDuration() + ")" : ""));
                endDto.setStatus("Completed");
                endDto.setReferenceId(String.valueOf(sg.getId()) + "_end");
                endDto.setProcedureName(sg.getProcedureName());
                endDto.setOtRoom(sg.getOtRoom());
                endDto.setSurgeryDoctorName(sg.getDoctorName());
                if(sg.getActualStartTime() != null) {
                    endDto.setSurgeryActualStartTime(sg.getActualStartTime().toLocalTime());
                }
                endDto.setSurgeryActualEndTime(sg.getActualEndTime().toLocalTime());
                
                String durationStr = sg.getTotalDuration();
                if (durationStr == null && sg.getActualStartTime() != null && sg.getActualEndTime() != null) {
                    long totalSeconds = ChronoUnit.SECONDS.between(sg.getActualStartTime(), sg.getActualEndTime());
                    long hours = totalSeconds / 3600;
                    long minutes = (totalSeconds % 3600) / 60;
                    long seconds = totalSeconds % 60;
                    if (hours > 0) {
                        durationStr = String.format("%02d:%02d:%02d", hours, minutes, seconds);
                    } else {
                        durationStr = String.format("%02d:%02d", minutes, seconds);
                    }
                }
                endDto.setTotalDuration(durationStr);
                endDto.setObservationNotes(sg.getObservationNotes());
                timeline.add(endDto);
            }
        }
        // 8. Medical Notes
        List<ClinicalNoteObservation> medicalNotes = clinicalNoteObservationRepository.findByPatientCode(patientCode);
        for (ClinicalNoteObservation note : medicalNotes) {
            PatientVisitDetailedTimelineDto dto = new PatientVisitDetailedTimelineDto();
            dto.setEventType("medical note");
            dto.setTimestamp(note.getCreatedAt());
            dto.setDescription("Medical note added by " + note.getDoctorName());
            dto.setMedicalNoteText(note.getNoteText());
            dto.setMedicalNoteDoctorName(note.getDoctorName());
            if (note.getAttachments() != null) {
                dto.setMedicalNoteAttachments(note.getAttachments().stream().map(att -> {
                    ClinicalNoteAttachmentDto attDto = new ClinicalNoteAttachmentDto();
                    attDto.setFileName(att.getFileName());
                    attDto.setFileType(att.getFileType());
                    attDto.setFileData(att.getFileData());
                    return attDto;
                }).collect(Collectors.toList()));
            }
            timeline.add(dto);
        }

        // 9. Allergies
        List<PatientAllergy> allergies = patientAllergyRepository.findByPatientId(patientCode);
        for (PatientAllergy allergy : allergies) {
            PatientVisitDetailedTimelineDto dto = new PatientVisitDetailedTimelineDto();
            dto.setEventType("allergy");
            dto.setTimestamp(allergy.getCreatedAt());
            dto.setDescription("Allergy recorded by " + allergy.getDoctorName());
            dto.setAllergyDetails(allergy.getAllergyDetails());
            dto.setAllergyDoctorName(allergy.getDoctorName());
            timeline.add(dto);
        }

        Collections.sort(timeline);
        return timeline;
    }

    private boolean isDuringAdmission(LocalDateTime time, List<AdmissionWindow> windows) {
        if (time == null) return false;
        for (AdmissionWindow w : windows) {
            if (!time.isBefore(w.start) && !time.isAfter(w.end)) {
                return true;
            }
        }
        return false;
    }

    private static class AdmissionWindow {
        LocalDateTime start;
        LocalDateTime end;
        AdmissionWindow(LocalDateTime start, LocalDateTime end) {
            this.start = start;
            this.end = end;
        }
    }
}
