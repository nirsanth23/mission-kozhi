package com.hms.Backend.admin.dto;

import lombok.Data;

@Data
public class UserRegistrationRequest {
  // Common
  private String role;
  private String name;
  private String nic;
  private String dob;
  private String phoneCode;
  private String phone;
  private String email;

  // Role-specific
  private String specialization; // Doctor
  private String licenseNumber; // Doctor, Pharmacist
  private String lab; // Lab Technician
  private String ward; // Nurse, Doctor
  private String nurseType; // Nurse
  private String nurseCategory;
  private String departmentType;
  private Long departmentId;
  private String departmentName;
  
  // Image Base64 Data
  private String profilePic;
  // Verification Document (License or NIC Image)
  private String nicImage;
}
