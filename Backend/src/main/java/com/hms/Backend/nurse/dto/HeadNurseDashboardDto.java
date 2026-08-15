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

    // New Fields for Clinical Summary Revamp
    private String assignedUnit;
    private String currentShiftLabel;
    private int patientsInUnitCount;
    private int bedOccupancyPercent;
    private int criticalCasesCount;
    private int pendingOperationalIssuesCount;

    private int unitBedsTotal;
    private int unitBedsOccupied;
    private int unitBedsAvailable;
    private int unitAdmissionsToday;
    private int unitDischargesToday;
    private int unitTransfersToday;
    private int unitAwaitingBedToday;

    private List<CriticalPatientDetail> criticalPatients;
    private List<OperationalIssueDetail> operationalIssues;
    private List<UnitMovementDetail> unitMovements;

    @Data
    public static class CriticalPatientDetail {
        private String patientName;
        private String patientId;
        private String bed;
        private String ward;
        private String severityReason;
        private String lastVitalsTime;
    }

    @Data
    public static class OperationalIssueDetail {
        private String issue;
        private String priority;
    }

    @Data
    public static class UnitMovementDetail {
        private String patientName;
        private String action;
        private String time;
    }

    @Data
    public static class CoverageSummary {
        private String wardCode;
        private String wardName;
        private int assignedNursesCount;
        private String inchargeNurseId;
        private String inchargeNurseName;
        private boolean hasIncharge;
    }

    @Data
    public static class StaffDetail {
        private String nurseId;
        private String name;
        private String category;
        private String department;
        private String status;
    }

    @Data
    public static class OnDutyDetail {
        private String nurseId;
        private String name;
        private String wardCode;
        private String wardName;
        private Long shiftId;
        private String shiftLabel;
        private String startTime;
        private String endTime;
        private String workType;
    }

    @Data
    public static class UnassignedDetail {
        private String nurseId;
        private String name;
        private String category;
        private String department;
        private String reason;
    }

    @Data
    public static class WardWithoutInchargeDetail {
        private String wardCode;
        private String wardName;
        private String date;
        private Long shiftId;
        private String shiftLabel;
        private int assignedStaffCount;
        private boolean needsIncharge;
    }
}
