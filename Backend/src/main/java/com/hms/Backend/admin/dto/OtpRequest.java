package com.hms.Backend.admin.dto;

import lombok.Data;

@Data
public class OtpRequest {
  private String email;
  private String otp; // optional, only used for verify endpoint
}
