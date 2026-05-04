package com.hms.Backend.doctor.dto;

import lombok.Data;

// Summary of a lab test request attached to a specific visit.
@Data
public class DoctorVisitLabRequestItemDto {

    private String testCode;
    private String testName;
    private String requestedBefore;
    private String specification;
    private Boolean emergency;
    private String status;
















}
