package com.hms.Backend.nurse.dto;

import java.util.List;

public class NurseContextDto {
    private String nurseId;
    private String nurseName;
    private String email;
    private String role;
    private String nurseType;
    private String assignmentType;
    private String wardNumber;
    private Long assignedWardId;
    private String assignedWardCode;
    private Long assignedDepartmentId;
    private String assignedDepartmentName;
    private String assignedDepartmentCode;
    private List<String> shiftAssignments;
    private List<String> permissions;
    private List<String> features;

    public String getNurseId() { return nurseId; }
    public void setNurseId(String nurseId) { this.nurseId = nurseId; }
    public String getNurseName() { return nurseName; }
    public void setNurseName(String nurseName) { this.nurseName = nurseName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getNurseType() { return nurseType; }
    public void setNurseType(String nurseType) { this.nurseType = nurseType; }
    public String getAssignmentType() { return assignmentType; }
    public void setAssignmentType(String assignmentType) { this.assignmentType = assignmentType; }
    public String getWardNumber() { return wardNumber; }
    public void setWardNumber(String wardNumber) { this.wardNumber = wardNumber; }
    public Long getAssignedWardId() { return assignedWardId; }
    public void setAssignedWardId(Long assignedWardId) { this.assignedWardId = assignedWardId; }
    public String getAssignedWardCode() { return assignedWardCode; }
    public void setAssignedWardCode(String assignedWardCode) { this.assignedWardCode = assignedWardCode; }
    public Long getAssignedDepartmentId() { return assignedDepartmentId; }
    public void setAssignedDepartmentId(Long assignedDepartmentId) { this.assignedDepartmentId = assignedDepartmentId; }
    public String getAssignedDepartmentName() { return assignedDepartmentName; }
    public void setAssignedDepartmentName(String assignedDepartmentName) { this.assignedDepartmentName = assignedDepartmentName; }
    public String getAssignedDepartmentCode() { return assignedDepartmentCode; }
    public void setAssignedDepartmentCode(String assignedDepartmentCode) { this.assignedDepartmentCode = assignedDepartmentCode; }
    public List<String> getShiftAssignments() { return shiftAssignments; }
    public void setShiftAssignments(List<String> shiftAssignments) { this.shiftAssignments = shiftAssignments; }
    public List<String> getPermissions() { return permissions; }
    public void setPermissions(List<String> permissions) { this.permissions = permissions; }
    public List<String> getFeatures() { return features; }
    public void setFeatures(List<String> features) { this.features = features; }
}
