package com.hms.Backend.lab.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabResultTemplateDto {

    private Long itemId;
    private String testCode;
    private String testName;
    private String resultType;

    // For MULTIPLE_NUMERIC panels
    private List<ParameterTemplate> parameters;

    // For SENSITIVITY_TABLE
    private List<String> antibiotics;

    // For POSITIVE_NEGATIVE — null unless multi-analyte (e.g. Dengue IgM/IgG)
    private List<String> positiveNegativeOptions;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ParameterTemplate {
        private String name;
        private String unit;
        private Double refLow;
        private Double refHigh;
    }
}
