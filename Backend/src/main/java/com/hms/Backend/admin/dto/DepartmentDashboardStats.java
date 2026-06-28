package com.hms.Backend.admin.dto;

import lombok.Data;

@Data
public class DepartmentDashboardStats {
    private long totalDepartments;
    private long activeStaff;
    private String hodsAppointed;
    private int avgBedUtilization;

    public DepartmentDashboardStats(long totalDepartments, long activeStaff, String hodsAppointed, int avgBedUtilization) {
        this.totalDepartments = totalDepartments;
        this.activeStaff = activeStaff;
        this.hodsAppointed = hodsAppointed;
        this.avgBedUtilization = avgBedUtilization;
    }
}
