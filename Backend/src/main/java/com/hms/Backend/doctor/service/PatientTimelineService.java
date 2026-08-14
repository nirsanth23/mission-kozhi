package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.dto.PatientTimelineDto;
import com.hms.Backend.doctor.model.*;
import com.hms.Backend.doctor.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PatientTimelineService {

    private final PatientVisitRepository visitRepository;
    private final DoctorReferralRepository referralRepository;
    private final InpatientHistoryRepository inpatientHistoryRepository;
    private final DoctorPrescriptionRepository prescriptionRepository;
    private final DoctorLabRequestRepository labRequestRepository;
    private final DischargedPatientRepository dischargedPatientRepository;
    private final DoctorInpatientRepository activeInpatientRepository;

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

        // Prescriptions
        List<DoctorPrescription> prescriptions = prescriptionRepository.findByPatientCodeOrderBySentToPharmacyAtDesc(patientCode);
        for (DoctorPrescription p : prescriptions) {
            if (p.getVisitId() != null) continue; // Will be inside visit details
            
            if (p.getSentToPharmacyAt() != null) {
                boolean inWindow = false;
                for (AdmissionWindow w : windows) {
                    if (!p.getSentToPharmacyAt().isBefore(w.start) && !p.getSentToPharmacyAt().isAfter(w.end)) {
                        inWindow = true;
                        break;
                    }
                }
                if (inWindow) {
                    PatientTimelineDto dto = new PatientTimelineDto();
                    dto.setEventType("checking in");
                    dto.setTimestamp(p.getSentToPharmacyAt());
                    dto.setDescription("Prescription sent to pharmacy");
                    dto.setStatus(p.getStatus());
                    dto.setReferenceId(String.valueOf(p.getId()));
                    timeline.add(dto);
                }
            }
        }

        // Lab Requests
        List<DoctorLabRequest> labRequests = labRequestRepository.findByPatientCodeOrderBySentToLabAtDesc(patientCode);
        for (DoctorLabRequest r : labRequests) {
            if (r.getVisitId() != null) continue; // Will be inside visit details
            
            if (r.getSentToLabAt() != null) {
                boolean inWindow = false;
                for (AdmissionWindow w : windows) {
                    if (!r.getSentToLabAt().isBefore(w.start) && !r.getSentToLabAt().isAfter(w.end)) {
                        inWindow = true;
                        break;
                    }
                }
                if (inWindow) {
                    PatientTimelineDto dto = new PatientTimelineDto();
                    dto.setEventType("checking in");
                    dto.setTimestamp(r.getSentToLabAt());
                    dto.setDescription("Lab tests requested");
                    dto.setStatus(r.getStatus());
                    dto.setReferenceId(String.valueOf(r.getId()));
                    timeline.add(dto);
                }
            }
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
