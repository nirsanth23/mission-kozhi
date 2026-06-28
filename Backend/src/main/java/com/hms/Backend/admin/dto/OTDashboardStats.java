package com.hms.Backend.admin.dto;

import lombok.Data;
import java.util.List;

@Data
public class OTDashboardStats {
    private int activeSurgeries;
    private int emergencySurgeries;
    private int totalOTRooms;
    private int availableOTRooms;
    private int pendingClearance;
    private int surgeonsOnDuty;
    private int standbyDocs;
    
    private List<OTRoomStatus> roomStatuses;

    @Data
    public static class OTRoomStatus {
        private String roomName;
        private String status;
        private String patientName;
        private String procedureName;
        private String surgeonName;
        private String bloodRequirement;
        private boolean isEmergency;
        private Integer cleaningProgress;
    }
}
