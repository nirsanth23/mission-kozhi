package com.hms.Backend.doctor.dto;

import com.hms.Backend.lab.model.enums.LabCategory;
import com.hms.Backend.lab.model.enums.ResultType;
import com.hms.Backend.lab.model.enums.SampleType;
import lombok.Data;

// General information about an available laboratory test.
@Data
public class DoctorLabTestDto {
    private Long id;
    private String code;
    private String name;
    private LabCategory labCategory;
    private SampleType sampleType;
    private ResultType resultType;
    private Boolean active;
    private String parameterSchema;
}

