package com.hms.Backend.login.service;

import com.hms.Backend.admin.model.*;
import com.hms.Backend.admin.repository.*;
import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.springframework.http.HttpStatus.*;

/**
 * Handles forgot-password and reset-password for staff roles:
 * DOCTOR, NURSE, PHARMACIST, RECEPTIONIST, LAB_TECHNICIAN.
 *
 * Flow:
 *  1. Staff enters their username (staff ID, e.g. HMS-DOC-001).
 *  2. We look up the user in `users` table → get their role.
 *  3. We find their email from the matching role-specific table.
 *  4. We store a UUID reset token on the User entity and email a link.
 *  5. Staff click the link → StaffResetPassword page → POST /api/auth/reset-password.
 *  6. We validate the token, update the password, and clear the token.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class StaffPasswordResetService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;
    private final com.hms.Backend.login.repository.StaffSessionRepository staffSessionRepository;

    // Role-specific repositories (used to fetch the staff email by their staff ID)
    private final DoctorRepository doctorRepository;
    private final NurseRepository nurseRepository;
    private final PharmacistRepository pharmacistRepository;
    private final ReceptionistRepository receptionistRepository;
    private final LabTechnicianRepository labTechnicianRepository;

    // Shared password policy and validation
    private final PasswordPolicyRepository policyRepository;
    private final UserService userService;

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    @Value("${spring.mail.username:noreply@healingnestcare.com}")
    private String fromEmail;

    // ──────────────────────────────────────────────────────────────────────────
    // Step 1: Staff requests a password-reset link
    // ──────────────────────────────────────────────────────────────────────────

    @Transactional
    public Map<String, String> forgotPassword(String username) {
        if (username == null || username.isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Username is required");
        }

        // Security: always return the same message whether user exists or not
        Optional<User> userOpt = userRepository.findByUsername(username.trim());
        if (userOpt.isEmpty()) {
            return Map.of("message", "If this username exists, a reset link has been sent to the registered email.");
        }

        User user = userOpt.get();

        // Find the email from the appropriate role table
        String email = findEmailByRole(user.getUsername(), user.getRole());
        if (email == null || email.isBlank()) {
            log.warn("No email found for user {} (role {})", user.getUsername(), user.getRole());
            return Map.of("message", "If this username exists, a reset link has been sent to the registered email.");
        }

        // Generate token (expires in 1 hour)
        String token = UUID.randomUUID().toString();
        user.setResetPasswordToken(token);
        user.setResetTokenExpiresAt(LocalDateTime.now().plusHours(1));
        userRepository.save(user);

        // Send the email
        sendResetEmail(email, user.getFullName() != null ? user.getFullName() : user.getUsername(), token);

        return Map.of("message", "If this username exists, a reset link has been sent to the registered email.");
    }

    // ──────────────────────────────────────────────────────────────────────────
    // Step 2: Staff submits the new password
    // ──────────────────────────────────────────────────────────────────────────

    @Transactional
    public Map<String, String> resetPassword(String token, String newPassword) {
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Invalid reset token");
        }
        if (newPassword == null || newPassword.isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "New password is required");
        }

        // Fetch the active password policy and validate the new password
        // — the same check used by UserService.changePassword()
        com.hms.Backend.admin.model.PasswordPolicy policy = policyRepository.findByActive(true)
            .stream().findFirst().orElseGet(com.hms.Backend.admin.model.PasswordPolicy::new);
        try {
            userService.validatePassword(newPassword, policy);
        } catch (RuntimeException ex) {
            throw new ResponseStatusException(BAD_REQUEST, ex.getMessage());
        }

        User user = userRepository.findByResetPasswordToken(token)
            .orElseThrow(() -> new ResponseStatusException(BAD_REQUEST, "Invalid or expired password reset link."));

        if (user.getResetTokenExpiresAt() != null && LocalDateTime.now().isAfter(user.getResetTokenExpiresAt())) {
            throw new ResponseStatusException(BAD_REQUEST, "This password reset link has expired. Please request a new one.");
        }

        // Reject if new password is the same as the current password
        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw new ResponseStatusException(BAD_REQUEST, "New password must be different from your current password.");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setResetPasswordToken(null);
        user.setResetTokenExpiresAt(null);
        userRepository.save(user);
        
        staffSessionRepository.deleteByUserId(user.getId());

        log.info("Password reset successful for user: {}", user.getUsername());
        return Map.of("message", "Password reset successfully. You can now log in with your new password.");
    }

    // ──────────────────────────────────────────────────────────────────────────
    // Private helpers
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Looks up the staff email from the role-specific table using the username
     * (which is the staff ID, e.g. HMS-DOC-001).
     */
    private String findEmailByRole(String staffId, String role) {
        try {
            return switch (role.toUpperCase()) {
                case "DOCTOR" -> doctorRepository.findByDoctorId(staffId)
                    .map(Doctor::getEmail).orElse(null);
                case "NURSE" -> nurseRepository.findByNurseId(staffId)
                    .map(Nurse::getEmail).orElse(null);
                case "PHARMACIST" -> pharmacistRepository.findByPharmacistId(staffId)
                    .map(Pharmacist::getEmail).orElse(null);
                case "RECEPTIONIST" -> receptionistRepository.findByReceptionistId(staffId)
                    .map(Receptionist::getEmail).orElse(null);
                case "LAB_TECHNICIAN" -> labTechnicianRepository.findByLabTechId(staffId)
                    .map(LabTechnician::getEmail).orElse(null);
                default -> {
                    log.warn("No email lookup configured for role: {}", role);
                    yield null;
                }
            };
        } catch (Exception e) {
            log.error("Error finding email for staffId {} role {}: {}", staffId, role, e.getMessage());
            return null;
        }
    }

    private void sendResetEmail(String toEmail, String staffName, String token) {
        try {
            String resetUrl = frontendUrl + "/reset-password?token=" + token;
            String subject = "Reset Your Healing Nest Care Staff Account Password";

            String htmlBody = buildEmailHtml(staffName, resetUrl);

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail, "Healing Nest Care");
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);
            
            // Embed the logo inline
            try {
                helper.addInline("logoImage", new org.springframework.core.io.ClassPathResource("static/healing_nest_logo.png"));
            } catch (Exception ignored) {}

            mailSender.send(message);

            log.info("Staff password reset email sent to: {}", toEmail);
        } catch (Exception e) {
            log.error("Failed to send staff reset email to {}: {}", toEmail, e.getMessage());
            // Don't throw — the token is still valid even if email fails in dev
        }
    }

    private String buildEmailHtml(String staffName, String resetUrl) {
        // Use cid:logoImage — the logo is embedded as an inline CID attachment
        // by sendResetEmail(), which is fully supported by all email clients
        // including when the message is delivered to the Spam/Junk folder.
        // Base64 Data URIs are stripped by most spam filters.
        return """
            <!DOCTYPE html>
            <html>
            <head><meta charset="UTF-8"></head>
            <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 0;">
                <tr><td align="center">
                  <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.07);">
                    <!-- Header -->
                    <tr>
                      <td style="background:linear-gradient(135deg,#061E8A 0%%,#0a2fa0 100%%);padding:32px 40px;text-align:center;">
                        <img src="cid:logoImage" alt="Healing Nest Care Logo" style="width: 80px; height: auto; margin-bottom: 12px; background: white; padding: 8px; border-radius: 12px;" />
                        <h1 style="color:#ffffff;margin:0;font-size:22px;font-weight:700;letter-spacing:-0.5px;">Healing Nest Care</h1>
                        <p style="color:rgba(255,255,255,0.7);margin:6px 0 0;font-size:13px;">Hospital Management System</p>
                      </td>
                    </tr>
                    <!-- Body -->
                    <tr>
                      <td style="padding:40px;">
                        <h2 style="color:#0f172a;font-size:20px;margin:0 0 8px;">Password Reset Request</h2>
                        <p style="color:#64748b;font-size:15px;margin:0 0 20px;">Dear %s,</p>
                        <p style="color:#475569;font-size:15px;line-height:1.7;margin:0 0 32px;">
                          We received a request to reset your staff account password. Click the button below to choose a new password.
                          If you didn't request this, you can safely ignore this email — your account remains secure.
                        </p>
                        <div style="text-align:center;margin:32px 0;">
                          <a href="%s" style="display:inline-block;background:#061E8A;color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:10px;font-size:15px;font-weight:600;letter-spacing:0.3px;">Reset My Password</a>
                        </div>
                        <p style="color:#94a3b8;font-size:13px;text-align:center;margin:0;">This link expires in 1 hour.</p>
                      </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                      <td style="background:#f8fafc;padding:20px 40px;border-top:1px solid #e2e8f0;text-align:center;">
                        <p style="color:#94a3b8;font-size:12px;margin:0;">&copy; 2026 Healing Nest Care. All rights reserved.</p>
                      </td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """.formatted(staffName, resetUrl);
    }
}
