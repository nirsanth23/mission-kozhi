package com.hms.Backend.doctor.dto;

import lombok.Data;

@Data
public class DoctorReferralCreateRequestDto {

    private String patientCode;
    private String patientName;
    private String toDoctorCode;
    private String notes;
    private Long visitId;













}
