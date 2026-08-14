package com.hms.Backend.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminDashboardSummaryDto {
    private Long totalAdmissions;
    private Long pendingLabUrgent;
    private Long pendingLabRoutine;
    private Long activeLabTests;
    private List<DepartmentPerformanceDto> departments;
}
