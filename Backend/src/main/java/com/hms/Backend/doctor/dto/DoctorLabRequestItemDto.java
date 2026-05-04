package com.hms.Backend.doctor.dto;

import lombok.Data;

// Represents a single test requested within a larger lab order.
@Data
public class DoctorLabRequestItemDto {

    private Long id;
    private String testCode;
    private String testName;
    private String requestedBefore;
    private String specification;
    private Boolean emergency;
















}
