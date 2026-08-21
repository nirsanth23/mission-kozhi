package com.hms.Backend.login.service;

import com.hms.Backend.admin.model.PasswordPolicy;
import com.hms.Backend.admin.repository.PasswordPolicyRepository;
import com.hms.Backend.login.model.User;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class MfaService {

    @Autowired
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:noreply@healingnestcare.com}")
    private String fromEmail;

    @Autowired
    private PasswordPolicyRepository passwordPolicyRepository;

    @Autowired
    private com.hms.Backend.admin.repository.DoctorRepository doctorRepository;

    @Autowired
    private com.hms.Backend.admin.repository.NurseRepository nurseRepository;

    @Autowired
    private com.hms.Backend.admin.repository.PharmacistRepository pharmacistRepository;

    @Autowired
    private com.hms.Backend.admin.repository.LabTechnicianRepository labTechnicianRepository;

    @Autowired
    private com.hms.Backend.admin.repository.ReceptionistRepository receptionistRepository;

    @Autowired
    private com.hms.Backend.login.repository.UserRepository userRepository;

    // Removed temporary memory storage for MFA codes in favor of database storage

    public void generateAndSendCode(User user) {
        // Fetch expiry minutes from PasswordPolicy
        int expiryMinutes = 10; // Default fallback
        try {
            PasswordPolicy policy = passwordPolicyRepository.findAll().stream()
                    .filter(PasswordPolicy::isActive)
                    .findFirst()
                    .orElse(null);
            if (policy != null) {
                expiryMinutes = policy.getMfaCodeExpiryMinutes();
            }
        } catch (Exception e) {
            System.err.println("Failed to fetch password policy, defaulting expiry to 10 minutes.");
        }

        // Check rate limiting (60 seconds cooldown)
        if (user.getMfaCodeExpiresAt() != null) {
            LocalDateTime now = LocalDateTime.now();
            if (user.getMfaCodeExpiresAt().isAfter(now)) {
                long secondsUntilExpiry = java.time.Duration.between(now, user.getMfaCodeExpiresAt()).getSeconds();
                long maxSeconds = expiryMinutes * 60L;
                if (maxSeconds - secondsUntilExpiry < 60) {
                    throw new RuntimeException("Please wait at least 60 seconds before requesting a new code.");
                }
            }
        }

        // Generate a 6-digit MFA code using SecureRandom
        java.security.SecureRandom random = new java.security.SecureRandom();
        String code = String.format("%06d", random.nextInt(1000000));


        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(expiryMinutes);

        // Save to User entity
        user.setMfaCode(code);
        user.setMfaCodeExpiresAt(expiresAt);
        userRepository.save(user);

        // Resolve user's actual email address based on role
        String email = null;
        String role = user.getRole();
        String username = user.getUsername();

        if ("DOCTOR".equalsIgnoreCase(role)) {
            email = doctorRepository.findByDoctorId(username)
                    .map(com.hms.Backend.admin.model.Doctor::getEmail)
                    .orElse(null);
        } else if ("NURSE".equalsIgnoreCase(role)) {
            email = nurseRepository.findByNurseId(username)
                    .map(com.hms.Backend.admin.model.Nurse::getEmail)
                    .orElse(null);
        } else if ("PHARMACIST".equalsIgnoreCase(role)) {
            email = pharmacistRepository.findByPharmacistId(username)
                    .map(com.hms.Backend.admin.model.Pharmacist::getEmail)
                    .orElse(null);
        } else if ("LAB_TECHNICIAN".equalsIgnoreCase(role)) {
            email = labTechnicianRepository.findByLabTechId(username)
                    .map(com.hms.Backend.admin.model.LabTechnician::getEmail)
                    .orElse(null);
        } else if ("RECEPTIONIST".equalsIgnoreCase(role)) {
            email = receptionistRepository.findByReceptionistId(username)
                    .map(com.hms.Backend.admin.model.Receptionist::getEmail)
                    .orElse(null);
        }

        if (email == null || email.isEmpty()) {
            throw new RuntimeException("Invalid role or missing email for MFA verification: " + role);
        }

        String logoSrc = com.hms.Backend.util.EmailLogoUtil.getLogoDataUri();
        String htmlBody = """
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
                        <img src="%s" alt="Healing Nest Care Logo" style="width: 80px; height: auto; margin-bottom: 12px; background: white; padding: 8px; border-radius: 12px;" />
                        <h1 style="color:#ffffff;margin:0;font-size:22px;font-weight:700;letter-spacing:-0.5px;">Healing Nest Care</h1>
                        <p style="color:rgba(255,255,255,0.7);margin:6px 0 0;font-size:13px;">Hospital Management System</p>
                      </td>
                    </tr>
                    <!-- Body -->
                    <tr>
                      <td style="padding:40px;">
                        <h2 style="color:#0f172a;font-size:20px;margin:0 0 8px;">Verification Code</h2>
                        <p style="color:#64748b;font-size:15px;margin:0 0 20px;">Hello,</p>
                        <p style="color:#475569;font-size:15px;line-height:1.7;margin:0 0 32px;">
                          Your Hospital Management System verification code is: <strong style="font-size:18px;color:#061E8A;">%s</strong>
                          <br><br>
                          Please enter this code to complete authentication.
                        </p>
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
            """.formatted(logoSrc, code);

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail, "Healing Nest Care");
            helper.setTo(email);
            helper.setSubject("HMS - Verification Code");
            helper.setText(htmlBody, true);
            
            // Embed the logo inline
            try {
                helper.addInline("logoImage", new org.springframework.core.io.ClassPathResource("static/healing_nest_logo.png"));
            } catch (Exception ignored) {}

            mailSender.send(message);
            System.out.println("MFA verification code sent successfully to " + email);
        } catch (Exception e) {
            System.err.println("Failed to send MFA email to " + email + ". (SMTP may be down). The code is: " + code);
            e.printStackTrace();
        }
    }

    public String verifyCode(String username, String submittedCode) {
        User user = userRepository.findByUsername(username).orElse(null);

        if (user == null || user.getMfaCode() == null || user.getMfaCodeExpiresAt() == null) {
            return "EXPIRED_OR_NOT_FOUND";
        }

        if (LocalDateTime.now().isAfter(user.getMfaCodeExpiresAt())) {
            user.setMfaCode(null);
            user.setMfaCodeExpiresAt(null);
            userRepository.save(user);
            return "EXPIRED";
        }

        if (user.getMfaCode().equals(submittedCode)) {
            user.setMfaCode(null);
            user.setMfaCodeExpiresAt(null);
            userRepository.save(user);
            return "VALID";
        }

        return "INVALID";
    }

    public boolean checkMfaRequired(String username, String role) {
        if (username == null) return false;
        com.hms.Backend.login.model.User user = userRepository.findByUsername(username).orElse(null);
        if (user == null) return false;
        
        PasswordPolicy policy = passwordPolicyRepository.findAll().stream()
                .filter(PasswordPolicy::isActive)
                .findFirst()
                .orElse(null);

        boolean mfaRequired = false;
        if (policy != null && policy.isMfaEnabledGlobally()) {
            boolean roleEnforced = false;
            if (policy.getMfaEnforcedRoles() != null && !policy.getMfaEnforcedRoles().isEmpty()) {
                String[] roles = policy.getMfaEnforcedRoles().split(",");
                for (String r : roles) {
                    if (r.trim().equalsIgnoreCase(role)) {
                        roleEnforced = true;
                        break;
                    }
                }
            }
            if (roleEnforced && !user.isMfaExempt()) {
                mfaRequired = true;
            }
        }
        if (!mfaRequired && user.isMfaEnabled() && !user.isMfaExempt()) {
            mfaRequired = true;
        }

        // Hardcode exception: Admin role never requires MFA
        if ("ADMIN".equalsIgnoreCase(role)) {
            mfaRequired = false;
        }

        return mfaRequired;
    }
}
