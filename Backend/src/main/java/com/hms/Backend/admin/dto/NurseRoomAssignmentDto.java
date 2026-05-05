package com.hms.Backend.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class NurseRoomAssignmentDto {

    private Long id;
    private String nurseId;
    private String nurseName; // Added for display
    private Long roomId;
    private String roomNumber;
    private String wardUnit;
    private LocalDate assignmentDate;
    private Long shiftId;
    private String shiftLabel;
    private String workType;
    private String status;
    private String createdBy;
}
