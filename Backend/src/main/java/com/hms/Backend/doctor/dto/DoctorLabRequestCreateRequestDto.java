package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class DoctorLabRequestCreateRequestDto {

    private String clientRequestId;
    private String doctorCode;
    private String doctorName;
    private String patientCode;
    private String patientName;
    private String notes;
    private Long visitId;
    private List<DoctorLabRequestItemRequestDto> items = new ArrayList<>();





















}
