package com.hms.Backend.admin.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class DoctorDto {

  private Long id; // used in responses; ignored on create

  @NotBlank(message = "Name is required")
  private String name;

  @NotBlank(message = "Doctor ID is required")
  private String doctorId;

  @NotBlank(message = "Specialization is required")
  private String specialization;

  @NotBlank(message = "Phone is required")
  private String phone;

  private String status = "Available";
}
