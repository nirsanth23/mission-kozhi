package com.hms.Backend.doctor.dto;

import lombok.Data;

// Sent by the frontend when starting a brand new patient visit.
@Data
public class DoctorConsultationVisitCreateRequestDto {

    private String patientCode;
    private String doctorCode;
    private String visitType;








}
