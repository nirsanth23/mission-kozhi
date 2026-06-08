package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

// The payload sent by the frontend when the doctor issues a new prescription.
@Data
public class DoctorPrescriptionCreateRequestDto {

    private String clientRequestId;
    private String doctorCode;
    private String patientCode;
    private String patientName;
    private String doctorName;
    private String notes;
    private Long visitId;
    private String priority;
    private List<DoctorPrescriptionItemRequestDto> items = new ArrayList<>();

    public DoctorPrescriptionCreateRequestDto() {
    }





















}
