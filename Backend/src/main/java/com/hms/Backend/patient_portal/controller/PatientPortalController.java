package com.hms.Backend.patient_portal.controller;

import com.hms.Backend.patient_portal.dto.*;
import com.hms.Backend.patient_portal.service.PatientPortalService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.security.Principal;

@RestController
@RequestMapping("/api/patient-portal")
@RequiredArgsConstructor
public class PatientPortalController {

    private final PatientPortalService patientPortalService;

    // ── Method 1: Patient self-registers ──────────────────────────────────────

    // Accepts registration data, creates a patient_registration + portal account, sends verification email
    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> register(@RequestBody PatientSelfRegisterRequestDto dto) {
        Map<String, String> result = patientPortalService.selfRegister(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    // Patient clicks the email verification link — activates their account
    @GetMapping("/verify-email")
    public ResponseEntity<Map<String, String>> verifyEmail(@RequestParam String token) {
        Map<String, String> result = patientPortalService.verifyEmail(token);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/dev-verify")
    public ResponseEntity<String> devVerify(@RequestBody Map<String, String> payload) {
        patientPortalService.devVerify(payload.get("email"));
        return ResponseEntity.ok("Verified");
    }

    // ── Method 2: Receptionist-registered patient sets password from email link ──

    @PostMapping("/set-password")
    public ResponseEntity<Map<String, String>> setPassword(@RequestBody SetPasswordRequestDto dto) {
        Map<String, String> result = patientPortalService.setPassword(dto);
        return ResponseEntity.ok(result);
    }

    // ── Method 3: Patient links their existing hospital record ────────────────

    // Patient provides name + phone to match their record; sends verify-and-set-password email
    @PostMapping("/link-account")
    public ResponseEntity<Map<String, String>> linkAccount(@RequestBody LinkAccountRequestDto dto) {
        Map<String, String> result = patientPortalService.linkAccount(dto);
        return ResponseEntity.ok(result);
    }

    // Patient verifies email AND sets password in one step (Method 3 completion)
    @PostMapping("/verify-and-set-password")
    public ResponseEntity<Map<String, String>> verifyAndSetPassword(@RequestBody SetPasswordRequestDto dto) {
        Map<String, String> result = patientPortalService.verifyAndSetPassword(dto);
        return ResponseEntity.ok(result);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // SECURITY: Forgot / Reset Password / Logout
    // ─────────────────────────────────────────────────────────────────────────

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@RequestBody ForgotPasswordRequestDto dto) {
        Map<String, String> result = patientPortalService.forgotPassword(dto);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@RequestBody ResetPasswordRequestDto dto) {
        Map<String, String> result = patientPortalService.resetPassword(dto);
        return ResponseEntity.ok(result);
    }

    // Authenticated patient changes their own password from inside the portal.
    // /api/patient-portal/** is permitAll, so the principal is checked here the
    // same way updateProfilePicture does it.
    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(
            @RequestBody ChangePasswordRequestDto dto,
            Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "You must be logged in to change your password."));
        }
        Map<String, String> result = patientPortalService.changePassword(principal.getName(), dto);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(Principal principal) {
        if (principal != null) {
            patientPortalService.logout(principal.getName());
        }
        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }

    @PutMapping("/profile-picture")
    public ResponseEntity<Map<String, String>> updateProfilePicture(
            @RequestBody Map<String, String> payload,
            Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        String profilePic = payload.get("profilePic");
        patientPortalService.updateProfilePicture(principal.getName(), profilePic);
        return ResponseEntity.ok(Map.of("message", "Profile picture updated successfully"));
    }

    // ── Shared login endpoint — all 3 methods converge here ──────────────────

    @PostMapping("/login")
    public ResponseEntity<PatientPortalLoginResponseDto> login(@RequestBody PatientPortalLoginRequestDto dto) {
        PatientPortalLoginResponseDto response = patientPortalService.login(dto);
        return ResponseEntity.ok(response);
    }
}
