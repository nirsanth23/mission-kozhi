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

        log.info("Comparing passwords for user: {}", user.getUsername());
        log.info("Raw password length: {}", request.getPassword() != null ? request.getPassword().length() : 0);
        
        //Password checking
        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            log.info("Password mismatch details - Provided: [{}], Stored hash: [{}]", 
                request.getPassword(), user.getPassword());
            logLoginFailure(user.getUsername(), "Invalid username or password");
            throw new RuntimeException("Invalid username or password");
        }

        log.info("Login successful for user: {} with role: {}", user.getUsername(), user.getRole());

        // Notify Admin on First Login
        if (Boolean.TRUE.equals(user.getFirstLogin()) && !"ADMIN".equals(user.getRole())) {
            user.setFirstLogin(false);
            createFirstLoginNotification(user);
        }
        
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