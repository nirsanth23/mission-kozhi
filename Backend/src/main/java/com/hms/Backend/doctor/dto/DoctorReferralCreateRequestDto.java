package com.hms.Backend.doctor.dto;

import lombok.Data;

// Payload sent when a doctor transfers a patient to another specialist.
@Data
public class DoctorReferralCreateRequestDto {

    private String patientCode;
    private String patientName;
    private String toDoctorCode;
    private String notes;
    private Long visitId;













}
