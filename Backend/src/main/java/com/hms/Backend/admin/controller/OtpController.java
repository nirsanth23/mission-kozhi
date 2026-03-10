package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.OtpRequest;
import com.hms.Backend.admin.service.OtpService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/otp")
@CrossOrigin(origins = { "http://localhost:5173", "http://localhost:5174" })
public class OtpController {

  @Autowired
  private OtpService otpService;

  @Autowired
  private com.hms.Backend.admin.service.UserValidationService validationService;

  @PostMapping("/send")
  public ResponseEntity<?> sendOtp(@RequestBody OtpRequest request) {
    try {
      validationService.validateEmailNotTaken(request.getEmail());
      otpService.generateAndSendOtp(request.getEmail());
      Map<String, String> response = new HashMap<>();
      response.put("message", "OTP sent successfully to " + request.getEmail());
      return ResponseEntity.ok(response);
    } catch (IllegalArgumentException e) {
      Map<String, String> response = new HashMap<>();
      response.put("error", e.getMessage());
      return ResponseEntity.badRequest().body(response);
    } catch (Exception e) {
      Map<String, String> response = new HashMap<>();
      response.put("error", "Failed to send OTP: " + e.getMessage());
      return ResponseEntity.internalServerError().body(response);
    }
  }

  @PostMapping("/verify")
  public ResponseEntity<?> verifyOtp(@RequestBody OtpRequest request) {
    boolean isValid = otpService.verifyOtp(request.getEmail(), request.getOtp());

    Map<String, Object> response = new HashMap<>();
    response.put("valid", isValid);

    if (isValid) {
      response.put("message", "OTP verified successfully");
      return ResponseEntity.ok(response);
    } else {
      response.put("message", "Invalid or expired OTP");
      return ResponseEntity.badRequest().body(response);
    }
  }
}
