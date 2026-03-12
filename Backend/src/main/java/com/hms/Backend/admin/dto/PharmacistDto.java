package com.hms.Backend.admin.dto;

import lombok.Data;

@Data
public class PharmacistDto {
  private Long id;
  private String name;
  private String pharmacistId;
  private String nic;
  private String phoneCode;
  private String phone;
  private String email;
  private String dob;
  private String licenseNumber;
  private String profilePic;
  private String licensePic;
  private String status = "Available";
}
