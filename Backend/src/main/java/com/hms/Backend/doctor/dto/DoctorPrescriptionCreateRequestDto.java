package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class DoctorPrescriptionCreateRequestDto {

    private String clientRequestId;
    private String doctorCode;
    private String patientCode;
    private String patientName;
    private String doctorName;
    private String notes;
    private Long visitId;
    private List<DoctorPrescriptionItemRequestDto> items = new ArrayList<>();

    public DoctorPrescriptionCreateRequestDto() {
    }





















}
