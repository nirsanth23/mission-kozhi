package com.hms.Backend.admin.dto;

import lombok.Data;

@Data
public class LabTechnicianDto {
  private Long id;
  private String name;
  private String labTechId;
  private String nic;
  private String phoneCode;
  private String phone;
  private String email;
  private String dob;
  private String assignedLab;
  private String profilePic;
  private String licensePic;
  private String status = "Available";
}
