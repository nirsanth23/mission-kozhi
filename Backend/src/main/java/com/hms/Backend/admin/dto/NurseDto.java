package com.hms.Backend.admin.dto;

import lombok.Data;

@Data
public class NurseDto {
  private Long id;
  private String name;
  private String nurseId;
  private String nic;
  private String phoneCode;
  private String phone;
  private String email;
  private String dob;
  private String profilePic;
  private String nicImage;
  private String status = "Available";
  private String nurseType;
}
