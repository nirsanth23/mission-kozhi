package com.hms.Backend.login.controller;

import com.hms.Backend.login.dto.LoginRequest;
import com.hms.Backend.login.dto.LoginResponse;
import com.hms.Backend.login.service.AuthService;
import com.hms.Backend.login.service.StaffPasswordResetService;
import com.hms.Backend.login.repository.UserRepository;
import com.hms.Backend.admin.annotation.Auditable;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import com.hms.Backend.login.dto.FirstLoginPasswordChangeRequest;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final StaffPasswordResetService staffPasswordResetService;
    private final UserRepository userRepository;
    private final com.hms.Backend.login.repository.StaffSessionRepository staffSessionRepository;
    private final com.hms.Backend.login.util.JwtUtil jwtUtil;

    @lombok.Data
    @lombok.EqualsAndHashCode(callSuper = true)
    public static class ExtendedLoginRequest extends com.hms.Backend.login.dto.LoginRequest {
        private String deviceToken;
    }

    //Catch the incoming JSON and maps it to ExtendedLoginRequest DTO
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody ExtendedLoginRequest request) {
        try {
            Object response = authService.login(request, request.getDeviceToken());
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.status(401).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/verify-mfa")
    public ResponseEntity<?> verifyMfa(@RequestBody Map<String, Object> payload) {
        try {
            String username = (String) payload.get("username");
            String code = (String) payload.get("code");
            Boolean rememberDevice = (Boolean) payload.get("rememberDevice");
            if (rememberDevice == null) {
                rememberDevice = false;
            }
            String deviceLabel = (String) payload.get("deviceLabel");

            Object response = authService.verifyMfa(username, code, rememberDevice, deviceLabel);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.status(401).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/logout")
    @Auditable(action = "LOGOUT", module = "Authentication")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> logout(jakarta.servlet.http.HttpServletRequest request) {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()) {
            String username = authentication.getName();
            userRepository.findByUsername(username).ifPresent(user -> {
                user.setActiveJwtToken(null);
                userRepository.save(user);
            });
            
            String authHeader = request.getHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String jwt = authHeader.substring(7);
                try {
                    String jti = jwtUtil.extractJti(jwt);
                    if (jti != null) {
                        staffSessionRepository.deleteByJti(jti);
                    }
                } catch (Exception e) {
                    // Ignore parsing errors on logout
                }
            }
        }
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

    @PostMapping("/first-login-change-password")
    public ResponseEntity<?> firstLoginChangePassword(@Valid @RequestBody FirstLoginPasswordChangeRequest request) {
        try {
            Object response = authService.firstLoginChangePassword(request);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.status(401).body(Map.of("message", e.getMessage()));
        }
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
