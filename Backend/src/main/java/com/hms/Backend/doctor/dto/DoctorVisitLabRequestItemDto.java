package com.hms.Backend.doctor.dto;

import lombok.Data;

@Data
public class DoctorVisitLabRequestItemDto {

    private String testCode;
    private String testName;
    private String requestedBefore;
    private String specification;
    private Boolean emergency;
    private String status;
















}
