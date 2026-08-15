package com.hms.Backend.login.controller;

import com.hms.Backend.login.dto.LoginRequest;
import com.hms.Backend.login.dto.LoginResponse;
import com.hms.Backend.login.service.AuthService;
import com.hms.Backend.login.service.StaffPasswordResetService;
import com.hms.Backend.admin.annotation.Auditable;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final StaffPasswordResetService staffPasswordResetService;

    //Catch the incoming JSON and maps it to LoginRequest DTO
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        try {
            LoginResponse response = authService.login(request);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.status(401).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/logout")
    @Auditable(action = "LOGOUT", module = "Authentication")
    public ResponseEntity<?> logout() {
        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }

    // ── Staff Forgot / Reset Password ─────────────────────────────────────────

    @PostMapping("/forgot-password")
    public ResponseEntity<?> staffForgotPassword(@RequestBody Map<String, String> payload) {
        String username = payload.get("username");
        Map<String, String> result = staffPasswordResetService.forgotPassword(username);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> staffResetPassword(@RequestBody Map<String, String> payload) {
        String token = payload.get("token");
        String newPassword = payload.get("newPassword");
        Map<String, String> result = staffPasswordResetService.resetPassword(token, newPassword);
        return ResponseEntity.ok(result);
    }

    // ─────────────────────────────────────────────────────────────────────────

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.hms.Backend.admin.service.HospitalProfileService hospitalProfileService;

    @GetMapping("/hospital-logo")
    public ResponseEntity<?> getHospitalLogo() {
        if (hospitalProfileService != null) {
            com.hms.Backend.admin.model.HospitalProfile profile = hospitalProfileService.getProfile();
            return ResponseEntity.ok(Map.of(
                "logoUrl", profile.getLogoUrl() != null ? profile.getLogoUrl() : "",
                "hospitalName", profile.getHospitalName() != null ? profile.getHospitalName() : "HealingNestCare"
            ));
        }
        return ResponseEntity.ok(Map.of("logoUrl", "", "hospitalName", "HealingNestCare"));
    }

    @GetMapping("/health")
    public ResponseEntity<?> health() {
        return ResponseEntity.ok(Map.of("status", "ok"));
    }
}
