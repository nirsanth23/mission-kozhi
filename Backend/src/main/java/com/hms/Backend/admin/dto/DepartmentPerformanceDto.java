package com.hms.Backend.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DepartmentPerformanceDto {
    private String name;
    private Integer inPatients;
    private Integer outPatients;
    private Integer physicians;
    private String waitTime; // e.g. "N/A"
}
