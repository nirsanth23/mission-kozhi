package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.annotation.Auditable;
import com.hms.Backend.admin.dto.UserRegistrationRequest;
import com.hms.Backend.admin.service.UserRegistrationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
public class UserRegistrationController {

  @Autowired
  private UserRegistrationService registrationService;

  // Register a new user
  @PostMapping("/register")
  @Auditable(action = "CREATE", module = "User Management")
  public ResponseEntity<?> registerUser(@RequestBody UserRegistrationRequest request) {
    try {
      Map<String, Object> result = registrationService.registerUser(request);
      return ResponseEntity.ok(result);
    } catch (IllegalArgumentException e) {
      Map<String, String> response = new HashMap<>();
      response.put("error", e.getMessage());
      return ResponseEntity.badRequest().body(response);
    } catch (Exception e) {
      Map<String, String> response = new HashMap<>();
      response.put("error", "Failed to register user: " + e.getMessage());
      return ResponseEntity.internalServerError().body(response);
    }
  }

  // Fetch user profile by ID and role
  @GetMapping("/{id}")
  public ResponseEntity<?> getUserProfile(@PathVariable Long id, @RequestParam String role) {
    try {
      Map<String, Object> profile = registrationService.getUserProfile(id, role);
      return ResponseEntity.ok(profile);
    } catch (IllegalArgumentException e) {
      Map<String, String> response = new HashMap<>();
      response.put("error", e.getMessage());
      return ResponseEntity.badRequest().body(response);
    } catch (Exception e) {
      Map<String, String> response = new HashMap<>();
      response.put("error", "Failed to fetch user profile: " + e.getMessage());
      return ResponseEntity.internalServerError().body(response);
    }
  }

  // Update user profile fields
  @PutMapping("/{id}")
  @Auditable(action = "UPDATE", module = "User Management")
  public ResponseEntity<?> updateUserProfile(@PathVariable Long id,
      @RequestBody com.hms.Backend.admin.dto.UserProfileUpdateRequest request) {
    try {
      Map<String, Object> result = registrationService.updateUserProfile(id, request);
      return ResponseEntity.ok(result);
    } catch (IllegalArgumentException e) {
      Map<String, String> response = new HashMap<>();
      response.put("error", e.getMessage());
      return ResponseEntity.badRequest().body(response);
    } catch (Exception e) {
      Map<String, String> response = new HashMap<>();
      response.put("error", "Failed to update user profile: " + e.getMessage());
      return ResponseEntity.internalServerError().body(response);
    }
  }

  // Trigger a secure password reset email for an internal user
  @PostMapping("/{id}/send-password-reset")
  @Auditable(action = "PASSWORD_RESET_REQUEST", module = "User Management")
  public ResponseEntity<?> sendPasswordResetLink(@PathVariable Long id, @RequestParam String role) {
    try {
      Map<String, Object> result = registrationService.sendPasswordResetLink(id, role);
      return ResponseEntity.ok(result);
    } catch (IllegalArgumentException e) {
      Map<String, String> response = new HashMap<>();
      response.put("error", e.getMessage());
      return ResponseEntity.badRequest().body(response);
    } catch (Exception e) {
      Map<String, String> response = new HashMap<>();
      response.put("error", "Failed to send password reset link: " + e.getMessage());
      return ResponseEntity.internalServerError().body(response);
    }
  }
  // Update user status (activate/deactivate)
  @PatchMapping("/{id}/status")
  @Auditable(action = "UPDATE_STATUS", module = "User Management")
  public ResponseEntity<?> updateUserStatus(@PathVariable Long id, @RequestBody Map<String, String> payload) {
    try {
      String status = payload.get("status");
      String role = payload.get("role");

      // Normalize role aliases
      if (role != null) {
        switch (role.trim()) {
          case "Lab Tech", "LabTechnician", "LAB_TECHNICIAN" -> role = "Lab Technician";
          case "DOCTOR" -> role = "Doctor";
          case "NURSE" -> role = "Nurse";
          case "PHARMACIST" -> role = "Pharmacist";
          case "RECEPTIONIST" -> role = "Receptionist";
        }
      }

      if (status == null || status.isBlank()) {
        throw new IllegalArgumentException("Status is required");
      }
      if (role == null || role.isBlank()) {
        throw new IllegalArgumentException("Role is required");
      }

      Map<String, Object> result = registrationService.updateUserStatus(id, role, status);
      return ResponseEntity.ok(result);
    } catch (IllegalArgumentException e) {
      Map<String, String> response = new HashMap<>();
      response.put("error", e.getMessage());
      return ResponseEntity.badRequest().body(response);
    } catch (Exception e) {
      Map<String, String> response = new HashMap<>();
      response.put("error", "Failed to update user status: " + e.getMessage());
      return ResponseEntity.internalServerError().body(response);
    }
  }
}
