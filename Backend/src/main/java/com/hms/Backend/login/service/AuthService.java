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

    //Username checking
    public LoginResponse login(LoginRequest request) {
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

        // Notify Admin on First Login
        if (Boolean.TRUE.equals(user.getFirstLogin()) && !"ADMIN".equals(user.getRole())) {
            user.setFirstLogin(false);
            createFirstLoginNotification(user);
        }
        
        // ── Reset lockout state on successful login ───────────────────────────
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setLastLoginAt(java.time.LocalDateTime.now());
        userRepository.save(user);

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

        String token = jwtUtil.generateToken(user.getUsername(), user.getRole());
        user.setActiveJwtToken(token);
        userRepository.save(user);
        return new LoginResponse(token, user.getRole(), user.getUsername(), user.getFullName());
    }

    private void createFirstLoginNotification(User user) {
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