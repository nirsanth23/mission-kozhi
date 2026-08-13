package com.hms.Backend.doctor.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class PatientTimelineDto implements Comparable<PatientTimelineDto> {
    private String eventType; // "New consultation", "Follow up", "Admitted", "Checking in", "Referal", "Moved to another ward", "Discharged"
    private LocalDateTime timestamp;
    private String description;
    private String status;
    private String referenceId; // VisitId or other reference

    @Override
    public int compareTo(PatientTimelineDto o) {
        if (this.timestamp == null || o.getTimestamp() == null) {
            return 0;
        }
        // Descending order
        return o.getTimestamp().compareTo(this.timestamp);
    }
}
