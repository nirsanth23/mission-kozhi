package com.hms.Backend.lab.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabAvailabilityDto {
    private Long id;
    private String testCode;
    private String testName;
    private String status;
}
