package com.hms.Backend.doctor.dto;

import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import com.hms.Backend.doctor.dto.ClinicalNoteAttachmentDto;

@Data
public class PatientVisitDetailedTimelineDto implements Comparable<PatientVisitDetailedTimelineDto> {
    private String eventType;
    private LocalDateTime timestamp;
    private String description;
    private String status;
    private String referenceId;

    // Consultation details
    private String visitType;
    private String doctorCode;
    private String notes;

    // Prescription details (when eventType = "prescription")
    private String prescriptionDoctorName;
    private String prescriptionPriority;
    private String prescriptionNotes;
    private List<PrescriptionItemDto> prescriptionItems;

    // Lab request details (when eventType = "lab request")
    private String labDoctorName;
    private String labNotes;
    private List<LabRequestItemDto> labRequestItems;

    // Surgery details (when eventType = "surgery schedule")
    private LocalDate surgeryDate;
    private LocalTime surgeryStartTime;
    private LocalTime surgeryEndTime;
    private String procedureName;
    private String casePriority;
    private String otRoom;
    private String primaryDiagnosis;
    private String preOpInstructions;
    private String surgeryDoctorName;
    private LocalTime surgeryActualStartTime;
    private LocalTime surgeryActualEndTime;
    private String totalDuration;
    private String observationNotes;

    // Dressing details (when eventType = "dressing request")
    private String dressingType;
    private String dressingFrequency;
    private String dressingInstructions;
    private String dressingDiagnosis;
    private String dressingDoctorName;
    private String dressingRoomName;

    // Referral details (when eventType = "referral")
    private String referredByDoctorName;
    private String referredToDoctorName;
    private String referralNotes;

    // Inpatient details (when eventType = "admitted"/"moved"/"discharged")
    private String previousWard;
    private String previousBed;
    private String admitDoctorName;
    private String dischargeDoctorName;

    // Medical Notes details (when eventType = "medical note")
    private String medicalNoteText;
    private String medicalNoteDoctorName;
    private List<ClinicalNoteAttachmentDto> medicalNoteAttachments;

    // Allergy details (when eventType = "allergy")
    private String allergyDetails;
    private String allergyDoctorName;

    @Override
    public int compareTo(PatientVisitDetailedTimelineDto o) {
        if (this.timestamp == null || o.getTimestamp() == null) {
            return 0;
        }
        // Descending order
        return o.getTimestamp().compareTo(this.timestamp);
    }
}
