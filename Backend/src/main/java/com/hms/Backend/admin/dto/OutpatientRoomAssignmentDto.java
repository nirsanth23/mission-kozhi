package com.hms.Backend.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OutpatientRoomAssignmentDto {

    private Long id;
    private Long roomId;
    private String roomName;
    private String doctorId;
    private String doctorName;
    private String nurseId;
    private String nurseName;
    private LocalDate assignmentDate;
    private Long shiftId;
    private String shiftLabel;
    private String status;
    private String remarks;
    private String createdBy;
}
