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
    private List<String> allAssignedWardCodes = new java.util.ArrayList<>();
    private String wardCode;
    private Long assignedDepartmentId;
    private String assignedDepartmentName;
    private String assignedDepartmentCode;
    private String nurseCategory;
    private String departmentType;
    private Long departmentId;
    private String departmentName;
    private String clinicalAreaType;
    private String targetType;
    private Long targetId;
    private String targetName;
    private boolean isIncharge;
    private String workType;
    private Long shiftId;
    private String shiftLabel;
    private String shiftStart;
    private String shiftEnd;
    private String shiftDate;
    private List<String> shiftAssignments;
    private List<String> permissions;
    private List<String> features;
    private String dutyContextStatus;
    private String activeShiftStart;
    private String activeShiftEnd;
    private String nextShiftStart;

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
    
    public List<String> getAllAssignedWardCodes() { return allAssignedWardCodes; }
    public void setAllAssignedWardCodes(List<String> allAssignedWardCodes) { this.allAssignedWardCodes = allAssignedWardCodes; }

    public String getAssignedWardCode() { return assignedWardCode; }
    public void setAssignedWardCode(String assignedWardCode) { this.assignedWardCode = assignedWardCode; }
    public String getWardCode() { return wardCode; }
    public void setWardCode(String wardCode) { this.wardCode = wardCode; }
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

    public String getDutyContextStatus() { return dutyContextStatus; }
    public void setDutyContextStatus(String dutyContextStatus) { this.dutyContextStatus = dutyContextStatus; }
    public String getActiveShiftStart() { return activeShiftStart; }
    public void setActiveShiftStart(String activeShiftStart) { this.activeShiftStart = activeShiftStart; }
    public String getActiveShiftEnd() { return activeShiftEnd; }
    public void setActiveShiftEnd(String activeShiftEnd) { this.activeShiftEnd = activeShiftEnd; }
    public String getNextShiftStart() { return nextShiftStart; }
    public void setNextShiftStart(String nextShiftStart) { this.nextShiftStart = nextShiftStart; }

    public String getNurseCategory() { return nurseCategory; }
    public void setNurseCategory(String nurseCategory) { this.nurseCategory = nurseCategory; }
    public String getDepartmentType() { return departmentType; }
    public void setDepartmentType(String departmentType) { this.departmentType = departmentType; }
    public Long getDepartmentId() { return departmentId; }
    public void setDepartmentId(Long departmentId) { this.departmentId = departmentId; }
    public String getDepartmentName() { return departmentName; }
    public void setDepartmentName(String departmentName) { this.departmentName = departmentName; }
    public String getClinicalAreaType() { return clinicalAreaType; }
    public void setClinicalAreaType(String clinicalAreaType) { this.clinicalAreaType = clinicalAreaType; }
    public String getTargetType() { return targetType; }
    public void setTargetType(String targetType) { this.targetType = targetType; }
    public Long getTargetId() { return targetId; }
    public void setTargetId(Long targetId) { this.targetId = targetId; }
    public String getTargetName() { return targetName; }
    public void setTargetName(String targetName) { this.targetName = targetName; }
    public boolean getIsIncharge() { return isIncharge; }
    public void setIsIncharge(boolean isIncharge) { this.isIncharge = isIncharge; }
    public String getWorkType() { return workType; }
    public void setWorkType(String workType) { this.workType = workType; }
    public Long getShiftId() { return shiftId; }
    public void setShiftId(Long shiftId) { this.shiftId = shiftId; }
    public String getShiftLabel() { return shiftLabel; }
    public void setShiftLabel(String shiftLabel) { this.shiftLabel = shiftLabel; }
    public String getShiftStart() { return shiftStart; }
    public void setShiftStart(String shiftStart) { this.shiftStart = shiftStart; }
    public String getShiftEnd() { return shiftEnd; }
    public void setShiftEnd(String shiftEnd) { this.shiftEnd = shiftEnd; }
    public String getShiftDate() { return shiftDate; }
    public void setShiftDate(String shiftDate) { this.shiftDate = shiftDate; }
}
