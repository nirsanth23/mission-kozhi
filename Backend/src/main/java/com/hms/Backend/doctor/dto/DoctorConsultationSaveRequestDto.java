package com.hms.Backend.doctor.dto;

import lombok.Data;

// Carries the final diagnosis and status when completing a consultation.
@Data
public class DoctorConsultationSaveRequestDto {

    private String diagnosis;
    private String status;





}
