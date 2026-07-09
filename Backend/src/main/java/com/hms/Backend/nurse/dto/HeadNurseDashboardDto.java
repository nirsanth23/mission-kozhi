package com.hms.Backend.nurse.dto;

import lombok.Data;
import java.util.List;

@Data
public class HeadNurseDashboardDto {
    private int totalNurses;
    private int todayAssignedNurses;
    private int unassignedNurses;
    private int totalWards;
    private int wardsWithoutIncharge;
    private List<CoverageSummary> coverage;

    @Data
    public static class CoverageSummary {
        private String wardCode;
        private String wardName;
        private int assignedNursesCount;
        private String inchargeNurseId;
        private String inchargeNurseName;
        private boolean hasIncharge;
    }
}
