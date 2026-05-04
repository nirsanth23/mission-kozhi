package com.hms.Backend.doctor.dto;

import lombok.Data;

// Details sent by the doctor for a specific individual lab test request.
@Data
public class DoctorLabRequestItemRequestDto {

    private String testCode;
    private String testName;
    private String requestedBefore;
    private String specification;
    private Boolean emergency;













}
