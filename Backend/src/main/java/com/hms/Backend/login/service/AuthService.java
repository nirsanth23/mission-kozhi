package com.hms.Backend.login.service;

import com.hms.Backend.login.dto.LoginRequest;
import com.hms.Backend.login.dto.LoginResponse;
import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;
import com.hms.Backend.login.util.JwtUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final com.hms.Backend.admin.repository.AdminNotificationRepository notificationRepository;
    private final com.hms.Backend.admin.service.AuditLogService auditLogService;
    private final com.hms.Backend.login.repository.TrustedDeviceRepository trustedDeviceRepository;
    private final com.hms.Backend.login.service.MfaService mfaService;
    private final com.hms.Backend.admin.repository.PasswordPolicyRepository passwordPolicyRepository;
    private final com.hms.Backend.login.repository.StaffSessionRepository staffSessionRepository;
    private final com.hms.Backend.login.service.UserService userService;

    //Username checking (compatibility overload)
    public LoginResponse login(LoginRequest request) {
        Object response = login(request, null);
        if (response instanceof LoginResponse loginResponse) {
            return loginResponse;
        }
        throw new RuntimeException("MFA required for this login");
    }

    public Object login(LoginRequest request, String deviceToken) {
        log.info("Login attempt for user: {}", request.getUsername());
        var userOpt = userRepository.findByUsername(request.getUsername());

        if (userOpt.isEmpty()) {
            log.warn("User not found: {}", request.getUsername());
            logLoginFailure(request.getUsername(), "Invalid username or password");
            throw new RuntimeException("Invalid username or password");
        }

        User user = userOpt.get();

        if (!user.isEnabled()) {
            log.warn("Account disabled for user: {}", request.getUsername());
            logLoginFailure(user.getUsername(), "Your account has been deactivated. Please contact your administrator.");
            throw new RuntimeException("Your account has been deactivated. Please contact your administrator.");
        }

        // ── Account lockout check ────────────────────────────────────────────
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(java.time.LocalDateTime.now())) {
            log.warn("Login rejected for {}: Account is temporarily locked.", request.getUsername());
            logLoginFailure(user.getUsername(), "Account temporarily locked");
            throw new RuntimeException("Account temporarily locked. Please try again later.");
        }

        // ── MFA lockout check ────────────────────────────────────────────────
        if (user.getMfaLockedUntil() != null && user.getMfaLockedUntil().isAfter(java.time.LocalDateTime.now())) {
            log.warn("Login rejected for {}: Account is temporarily locked due to MFA failures.", request.getUsername());
            logLoginFailure(user.getUsername(), "MFA locked");
            throw new RuntimeException("Account temporarily locked due to MFA. Please try again later.");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            int attempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(attempts);
            if (attempts >= 5) {
                user.setLockedUntil(java.time.LocalDateTime.now().plusMinutes(15));
                log.warn("Account locked for {}: too many failed login attempts.", user.getUsername());
                userRepository.save(user);
                logLoginFailure(user.getUsername(), "Account temporarily locked");
                throw new RuntimeException("Account temporarily locked. Please try again later.");
            }
            userRepository.save(user);
            logLoginFailure(user.getUsername(), "Invalid username or password");
            throw new RuntimeException("Invalid username or password");
        }

        log.info("Login successful for user: {} with role: {}", user.getUsername(), user.getRole());

        // First login check removed here, will be handled at the end of the login/MFA flow
        // ── Reset lockout state on successful login ───────────────────────────
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setLastLoginAt(java.time.LocalDateTime.now());
        userRepository.save(user);

        // ── MFA Enforcement Verification ─────────────────────────────────────
        boolean skipMfa = true;
        com.hms.Backend.admin.model.PasswordPolicy policy = passwordPolicyRepository.findAll().stream()
                .filter(com.hms.Backend.admin.model.PasswordPolicy::isActive)
                .findFirst()
                .orElse(null);

        boolean mfaRequired = false;
        if (policy != null && policy.isMfaEnabledGlobally()) {
            boolean roleEnforced = false;
            if (policy.getMfaEnforcedRoles() != null && !policy.getMfaEnforcedRoles().isEmpty()) {
                String[] roles = policy.getMfaEnforcedRoles().split(",");
                for (String r : roles) {
                    if (r.trim().equalsIgnoreCase(user.getRole())) {
                        roleEnforced = true;
                        break;
                    }
                }
            }
            if (roleEnforced && !user.isMfaExempt()) {
                // Role is globally enforced and admin has NOT explicitly exempted this user
                mfaRequired = true;
            }
        }

        // Per-user override: admin has personally enabled MFA for this specific user
        // (only adds MFA, never removes it — removal is done via mfaExempt above)
        if (!mfaRequired && user.isMfaEnabled() && !user.isMfaExempt()) {
            mfaRequired = true;
        }

        // Hardcode exception: Admin role never requires MFA
        if ("ADMIN".equalsIgnoreCase(user.getRole())) {
            mfaRequired = false;
        }

        if (mfaRequired) {
            skipMfa = false;
        }

        if (!skipMfa) {
            // Check trusted device bypass
            if (deviceToken != null && !deviceToken.isEmpty()) {
                log.info("Checking trusted device token: {}", deviceToken);
                var deviceOpt = trustedDeviceRepository.findByDeviceToken(deviceToken);
                if (deviceOpt.isPresent()) {
                    var device = deviceOpt.get();
                    log.info("Found trusted device for userId: {}, expiresAt: {}", device.getUserId(), device.getExpiresAt());
                    if (device.getUserId().equals(user.getId()) &&
                            device.getExpiresAt().isAfter(java.time.LocalDateTime.now())) {
                        // Update device last used IP
                        device.setLastUsedIp(getIpAddress());
                        trustedDeviceRepository.save(device);
                        skipMfa = true;
                        log.info("Trusted device bypass successful for user: {}", user.getUsername());
                    } else {
                        log.warn("Trusted device check failed. Owner match: {}, Not expired: {}", 
                            device.getUserId().equals(user.getId()), 
                            device.getExpiresAt().isAfter(java.time.LocalDateTime.now()));
                    }
                } else {
                    log.warn("Device token not found in database: {}", deviceToken);
                }
            } else {
                log.info("No device token supplied for user: {}", user.getUsername());
            }
        }

        if (!skipMfa) {
            // Generate and send MFA code, returning custom map indicating MFA is required
            mfaService.generateAndSendCode(user);
            int expiryMinutes = 10;
            try {
                com.hms.Backend.admin.model.PasswordPolicy codeExpiryPolicy = passwordPolicyRepository.findAll().stream()
                        .filter(com.hms.Backend.admin.model.PasswordPolicy::isActive)
                        .findFirst()
                        .orElse(null);
                if (codeExpiryPolicy != null) {
                    expiryMinutes = codeExpiryPolicy.getMfaCodeExpiryMinutes();
                }
            } catch (Exception e) {
                log.error("Failed to read password policy for code expiry", e);
            }
            return java.util.Map.of(
                "mfaRequired", true, 
                "username", user.getUsername(), 
                "codeExpiryMinutes", expiryMinutes
            );
        }

        // Log login success
        try {
            auditLogService.logAction(
                user.getUsername(),
                user.getRole(),
                "LOGIN",
                "Authentication",
                "User logged in successfully",
                getIpAddress(),
                "SUCCESS"
            );
        } catch (Exception e) {
            log.error("Failed to log login success", e);
        }

        // ── First Login Enforcement ──────────────────────────────────────────
        if (Boolean.TRUE.equals(user.getFirstLogin()) && !"ADMIN".equals(user.getRole())) {
            String tempToken = java.util.UUID.randomUUID().toString();
            user.setResetPasswordToken(tempToken);
            user.setResetTokenExpiresAt(java.time.LocalDateTime.now().plusHours(1));
            userRepository.save(user);
            return java.util.Map.of(
                "requiresPasswordChange", true,
                "username", user.getUsername(),
                "tempToken", tempToken
            );
        }

        String jti = java.util.UUID.randomUUID().toString();
        String token = jwtUtil.generateToken(user.getUsername(), user.getRole(), jti);
        
        com.hms.Backend.login.model.StaffSession session = new com.hms.Backend.login.model.StaffSession();
        session.setUserId(user.getId());
        session.setJti(jti);
        session.setCreatedAt(java.time.LocalDateTime.now());
        session.setExpiresAt(java.time.LocalDateTime.now().plusHours(24)); // Align with JWT expiration
        staffSessionRepository.save(session);
        
        user.setActiveJwtToken(token);
        userRepository.save(user);
        return new LoginResponse(token, user.getRole(), user.getUsername(), user.getFullName());
    }

    public Object verifyMfa(String username, String code, boolean rememberDevice, String deviceLabel) {
        log.info("MFA verification attempt for user: {}", username);
        var userOpt = userRepository.findByUsername(username);
        if (userOpt.isEmpty()) {
            log.warn("User not found for MFA: {}", username);
            throw new RuntimeException("Invalid user");
        }

        User user = userOpt.get();

        if (!user.isEnabled()) {
            throw new RuntimeException("Your account has been deactivated. Please contact your administrator.");
        }

        // ── MFA lockout check ────────────────────────────────────────────────
        if (user.getMfaLockedUntil() != null && user.getMfaLockedUntil().isAfter(java.time.LocalDateTime.now())) {
            log.warn("MFA login rejected for {}: Account is temporarily locked due to MFA failures.", username);
            throw new RuntimeException("Account temporarily locked due to MFA. Please try again later.");
        }

        String verificationResult = mfaService.verifyCode(username, code);
        
        if ("EXPIRED".equals(verificationResult)) {
            throw new RuntimeException("Verification code has expired. Please request a new one.");
        }

        boolean isValid = "VALID".equals(verificationResult);

        if (!isValid) {
            int attempts = (user.getMfaFailedAttempts() != null ? user.getMfaFailedAttempts() : 0) + 1;
            user.setMfaFailedAttempts(attempts);
            if (attempts >= 5) {
                user.setMfaLockedUntil(java.time.LocalDateTime.now().plusMinutes(15));
                log.warn("MFA Account locked for {}: too many failed MFA attempts.", user.getUsername());
                userRepository.save(user);
                throw new RuntimeException("Account temporarily locked due to MFA. Please try again later.");
            }
            userRepository.save(user);
            
            int attemptsLeft = 5 - attempts;
            if ("EXPIRED_OR_NOT_FOUND".equals(verificationResult)) {
                throw new RuntimeException("No active verification session found. Please log in again.");
            } else {
                throw new RuntimeException("Invalid verification code. " + attemptsLeft + " attempts left.");
            }
        }

        // If valid, reset mfaFailedAttempts and mfaLockedUntil
        user.setMfaFailedAttempts(0);
        user.setMfaLockedUntil(null);
        user.setLastLoginAt(java.time.LocalDateTime.now());
        userRepository.save(user);

        // Log login success
        try {
            auditLogService.logAction(
                user.getUsername(),
                user.getRole(),
                "LOGIN",
                "Authentication",
                "User logged in successfully via MFA",
                getIpAddress(),
                "SUCCESS"
            );
        } catch (Exception e) {
            log.error("Failed to log MFA login success", e);
        }

        // ── First Login Enforcement ──────────────────────────────────────────
        if (Boolean.TRUE.equals(user.getFirstLogin()) && !"ADMIN".equals(user.getRole())) {
            String tempToken = java.util.UUID.randomUUID().toString();
            user.setResetPasswordToken(tempToken);
            user.setResetTokenExpiresAt(java.time.LocalDateTime.now().plusHours(1));
            userRepository.save(user);
            return java.util.Map.of(
                "requiresPasswordChange", true,
                "username", user.getUsername(),
                "tempToken", tempToken
            );
        }

        String jti = java.util.UUID.randomUUID().toString();
        String token = jwtUtil.generateToken(user.getUsername(), user.getRole(), jti);
        
        com.hms.Backend.login.model.StaffSession session = new com.hms.Backend.login.model.StaffSession();
        session.setUserId(user.getId());
        session.setJti(jti);
        session.setCreatedAt(java.time.LocalDateTime.now());
        session.setExpiresAt(java.time.LocalDateTime.now().plusHours(24)); // Align with JWT expiration
        staffSessionRepository.save(session);

        user.setActiveJwtToken(token);
        userRepository.save(user);

        String deviceToken = null;
        if (rememberDevice) {
            log.info("Generating trusted device token for user: {}", user.getUsername());
            // Create a new TrustedDevice row
            com.hms.Backend.login.model.TrustedDevice device = new com.hms.Backend.login.model.TrustedDevice();
            device.setUserId(user.getId());
            
            // Securely random deviceToken
            java.security.SecureRandom secureRandom = new java.security.SecureRandom();
            byte[] values = new byte[32];
            secureRandom.nextBytes(values);
            deviceToken = java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(values);
            device.setDeviceToken(deviceToken);
            
            device.setDeviceLabel(deviceLabel != null ? deviceLabel : "Unknown Device");
            device.setLastUsedIp(getIpAddress());
            device.setCreatedAt(java.time.LocalDateTime.now());
            
            // expiresAt = now + trustedDeviceDays from policy
            int trustedDays = 14; // Default fallback
            try {
                com.hms.Backend.admin.model.PasswordPolicy policy = passwordPolicyRepository.findAll().stream()
                        .filter(com.hms.Backend.admin.model.PasswordPolicy::isActive)
                        .findFirst()
                        .orElse(null);
                if (policy != null) {
                    trustedDays = policy.getTrustedDeviceDays();
                }
            } catch (Exception e) {
                log.error("Failed to read password policy for trusted device expiration", e);
            }
            device.setExpiresAt(java.time.LocalDateTime.now().plusDays(trustedDays));
            
            trustedDeviceRepository.save(device);
            log.info("Saved trusted device for user: {}, deviceToken: {}", user.getUsername(), deviceToken);
        } else {
            log.info("rememberDevice is false for user: {}", user.getUsername());
        }

        // Return a response map containing token and metadata
        java.util.Map<String, Object> response = new java.util.HashMap<>();
        response.put("token", token);
        response.put("role", user.getRole());
        response.put("username", user.getUsername());
        response.put("fullName", user.getFullName());
        if (deviceToken != null) {
            response.put("deviceToken", deviceToken);
        }
        return response;
    }

    public Object firstLoginChangePassword(com.hms.Backend.login.dto.FirstLoginPasswordChangeRequest request) {
        if (request.getTempToken() == null || request.getTempToken().isBlank()) {
            throw new RuntimeException("Invalid temporary token.");
        }
        if (request.getNewPassword() == null || request.getNewPassword().isBlank()) {
            throw new RuntimeException("New password is required.");
        }

        var userOpt = userRepository.findByResetPasswordToken(request.getTempToken());
        if (userOpt.isEmpty()) {
            throw new RuntimeException("Invalid or expired session. Please log in again.");
        }

        User user = userOpt.get();

        if (user.getResetTokenExpiresAt() != null && java.time.LocalDateTime.now().isAfter(user.getResetTokenExpiresAt())) {
            throw new RuntimeException("Session expired. Please log in again.");
        }

        // Validate the new password
        com.hms.Backend.admin.model.PasswordPolicy policy = passwordPolicyRepository.findByActive(true)
            .stream().findFirst().orElseGet(com.hms.Backend.admin.model.PasswordPolicy::new);
        try {
            userService.validatePassword(request.getNewPassword(), policy);
        } catch (RuntimeException ex) {
            throw new RuntimeException(ex.getMessage());
        }

        // Update password
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setResetPasswordToken(null);
        user.setResetTokenExpiresAt(null);
        
        // Unset first login and notify admin
        user.setFirstLogin(false);
        createFirstLoginNotification(user);
        
        userRepository.save(user);

        // Generate full JWT token
        String jti = java.util.UUID.randomUUID().toString();
        String token = jwtUtil.generateToken(user.getUsername(), user.getRole(), jti);
        
        com.hms.Backend.login.model.StaffSession session = new com.hms.Backend.login.model.StaffSession();
        session.setUserId(user.getId());
        session.setJti(jti);
        session.setCreatedAt(java.time.LocalDateTime.now());
        session.setExpiresAt(java.time.LocalDateTime.now().plusHours(24));
        staffSessionRepository.save(session);
        
        user.setActiveJwtToken(token);
        userRepository.save(user);
        
        String deviceToken = null;
        if (request.isRememberDevice()) {
            log.info("Generating trusted device token for user on first login: {}", user.getUsername());
            com.hms.Backend.login.model.TrustedDevice device = new com.hms.Backend.login.model.TrustedDevice();
            device.setUserId(user.getId());
            
            java.security.SecureRandom secureRandom = new java.security.SecureRandom();
            byte[] values = new byte[32];
            secureRandom.nextBytes(values);
            deviceToken = java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(values);
            device.setDeviceToken(deviceToken);
            
            device.setDeviceLabel(request.getDeviceLabel() != null ? request.getDeviceLabel() : "Unknown Device");
            device.setLastUsedIp(getIpAddress());
            device.setCreatedAt(java.time.LocalDateTime.now());
            
            int trustedDays = 14;
            if (policy != null) {
                trustedDays = policy.getTrustedDeviceDays();
            }
            device.setExpiresAt(java.time.LocalDateTime.now().plusDays(trustedDays));
            
            trustedDeviceRepository.save(device);
        }

        // Return a response map containing token and metadata
        java.util.Map<String, Object> response = new java.util.HashMap<>();
        response.put("token", token);
        response.put("role", user.getRole());
        response.put("username", user.getUsername());
        response.put("fullName", user.getFullName());
        if (deviceToken != null) {
            response.put("deviceToken", deviceToken);
        }
        return response;
    }

    public void createFirstLoginNotification(User user) {
        try {
            com.hms.Backend.admin.model.AdminNotification notification = new com.hms.Backend.admin.model.AdminNotification();
            notification.setTitle("First-Time Login Verified");
            notification.setMessage(user.getFullName() + " (" + user.getUsername() + ") has successfully logged in for the first time.");
            notification.setType("FIRST_LOGIN");
            notification.setRelatedUserId(user.getUsername());
            notificationRepository.save(notification);
        } catch (Exception e) {
            log.error("Failed to create first-login notification", e);
        }
    }

    private String getIpAddress() {
        try {
            org.springframework.web.context.request.RequestAttributes attrs = org.springframework.web.context.request.RequestContextHolder.getRequestAttributes();
            if (attrs instanceof org.springframework.web.context.request.ServletRequestAttributes servletRequestAttributes) {
                jakarta.servlet.http.HttpServletRequest httpServletRequest = servletRequestAttributes.getRequest();
                String ip = httpServletRequest.getHeader("X-Forwarded-For");
                if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
                    ip = httpServletRequest.getRemoteAddr();
                }
                return ip;
            }
        } catch (Exception e) {
            log.warn("Failed to get HttpServletRequest for login audit log IP: {}", e.getMessage());
        }
        return "UNKNOWN";
    }

    private void logLoginFailure(String username, String reason) {
        try {
            auditLogService.logAction(
                username,
                "UNKNOWN",
                "LOGIN",
                "Authentication",
                "Failed login attempt: " + reason,
                getIpAddress(),
                "FAILURE"
            );
        } catch (Exception e) {
            log.error("Failed to log login failure", e);
        }
    }
}