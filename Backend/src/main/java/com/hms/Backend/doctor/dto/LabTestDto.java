package com.hms.Backend.doctor.dto;

import com.hms.Backend.lab.model.enums.LabCategory;
import com.hms.Backend.lab.model.enums.ResultType;
import com.hms.Backend.lab.model.enums.SampleType;
import lombok.Data;

// Basic details of an individual laboratory test.
@Data
public class LabTestDto {
    private Long id;
    private String testCode;
    private String testName;
    private LabCategory labCategory;
    private SampleType sampleType;
    private ResultType resultType;
    private Boolean active;
}
