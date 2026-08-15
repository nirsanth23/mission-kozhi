package com.hms.Backend.doctor.dto;

import lombok.Data;

@Data
public class LabRequestItemDto {
    private String testName;
    private String testCode;
    private String status;
    private Boolean emergency;
    private String specification;
    private String resultValue;
    private String resultType;
}
