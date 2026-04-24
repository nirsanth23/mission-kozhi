package com.hms.Backend.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LabAssignmentDto {

    private Long id;
    private Long labId;
    private String labName;
    private String staffType;
    private String staffId;
    private String staffName;
    private LocalDate assignmentDate;
    private Long shiftId;
    private String shiftLabel;
    private String workRole;
    private String status;
    private String remarks;
    private String createdBy;
}
