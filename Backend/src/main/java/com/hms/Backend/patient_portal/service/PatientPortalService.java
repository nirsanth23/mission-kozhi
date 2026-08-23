package com.hms.Backend.patient_portal.service;

import com.hms.Backend.patient_portal.dto.*;
import com.hms.Backend.patient_portal.model.PatientPortalAccount;
import com.hms.Backend.patient_portal.repository.PatientPortalAccountRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import com.hms.Backend.receptionist.service.PatientRegistrationService;
import com.hms.Backend.login.util.JwtUtil;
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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.springframework.http.HttpStatus.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class PatientPortalService {

    private final PatientPortalAccountRepository portalAccountRepository;
    private final PatientRegistrationRepository patientRegistrationRepository;
    private final PatientRegistrationService patientRegistrationService;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final JavaMailSender mailSender;
    private final com.hms.Backend.admin.service.AuditLogService auditLogService;

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    @Value("${spring.mail.username:noreply@healingnestcare.com}")
    private String fromEmail;

    // ─────────────────────────────────────────────────────────────────────────
    // METHOD 1: Patient self-registers
    // ─────────────────────────────────────────────────────────────────────────

    @Transactional
    public Map<String, String> selfRegister(PatientSelfRegisterRequestDto dto) {
        // Validate required fields
        if (dto.getNic() == null || dto.getNic().isBlank())
            throw new ResponseStatusException(BAD_REQUEST, "NIC is required");
        if (dto.getEmail() == null || dto.getEmail().isBlank())
            throw new ResponseStatusException(BAD_REQUEST, "Email is required");
        if (dto.getPassword() == null || dto.getPassword().length() < 8)
            throw new ResponseStatusException(BAD_REQUEST, "Password must be at least 8 characters");

        // Check for duplicate email in portal accounts
        if (portalAccountRepository.findByEmail(dto.getEmail()).isPresent())
            throw new ResponseStatusException(CONFLICT, "This email is already registered for portal access");

        // Calculate age from dob
        int age = calculateAge(dto.getDob());

        // Get the next HMS patient ID
        String patientId = patientRegistrationService.getNextPatientId();

        // Create the patient_registration record
        PatientRegistration registration = new PatientRegistration();
        registration.setNic(dto.getNic());
        registration.setPatientId(patientId);
        registration.setName(dto.getFullName());
        registration.setEmail(dto.getEmail());
        registration.setMobileNumber(dto.getPhone());
        registration.setGender(dto.getGender());
        registration.setAge(age);
        registration.setAddress(dto.getAddress());
        patientRegistrationRepository.save(registration);

        // Generate verification token (expires in 24h)
        String token = UUID.randomUUID().toString();

        // Create portal account (password stored immediately, activation pending email verify)
        PatientPortalAccount account = new PatientPortalAccount();
        account.setPatientId(patientId);
        account.setEmail(dto.getEmail());
        account.setPortalPasswordHash(passwordEncoder.encode(dto.getPassword()));
        account.setRegistrationMethod("SELF_REGISTER");
        account.setPortalAccessStatus("PENDING_SETUP");
        account.setIsEmailVerified(false);
        account.setEmailVerificationToken(token);
        account.setTokenExpiresAt(LocalDateTime.now().plusHours(24));
        portalAccountRepository.save(account);

        // Send verification email
        sendEmail(dto.getEmail(), dto.getFullName(), "verify", token);

        return Map.of("message", "Registration successful. Please check your email to verify your account.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // METHOD 1 continuation: Verify email link click
    // ─────────────────────────────────────────────────────────────────────────

    @Transactional
    public Map<String, String> verifyEmail(String token) {
        PatientPortalAccount account = findByValidToken(token);

        account.setIsEmailVerified(true);
        account.setPortalAccessStatus("ACTIVE");
        account.setEmailVerificationToken(null);
        account.setTokenExpiresAt(null);
        portalAccountRepository.save(account);

        return Map.of("message", "Email verified successfully. You can now log in.");
    }

    @Transactional
    public void devVerify(String email) {
        portalAccountRepository.findByEmail(email).ifPresent(account -> {
            account.setIsEmailVerified(true);
            account.setPortalAccessStatus("ACTIVE");
            portalAccountRepository.save(account);
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // METHOD 2: Receptionist registers patient with email — trigger portal invite
    // Called from PatientRegistrationService after saving a patient with an email
    // ─────────────────────────────────────────────────────────────────────────

    @Transactional
    public void createPortalAccountForReceptionistPatient(String patientId, String patientName, String email) {
        // Skip if portal account already exists for this patient
        if (portalAccountRepository.findByPatientId(patientId).isPresent()) return;
        // Skip if email already in use
        if (portalAccountRepository.findByEmail(email).isPresent()) return;

        String token = UUID.randomUUID().toString();

        PatientPortalAccount account = new PatientPortalAccount();
        account.setPatientId(patientId);
        account.setEmail(email);
        account.setPortalPasswordHash(null); // Password not set yet
        account.setRegistrationMethod("RECEPTIONIST");
        account.setPortalAccessStatus("PENDING_SETUP");
        account.setIsEmailVerified(false);
        account.setEmailVerificationToken(token);
        account.setTokenExpiresAt(LocalDateTime.now().plusHours(24));
        portalAccountRepository.save(account);

        // Send "set your password" invitation email
        sendEmail(email, patientName, "set-password", token);
        log.info("Portal invitation email sent to patient {} ({})", patientId, email);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // METHOD 2 continuation: Patient sets password from email link
    // ─────────────────────────────────────────────────────────────────────────

    @Transactional
    public Map<String, String> setPassword(SetPasswordRequestDto dto) {
        if (dto.getPassword() == null || dto.getPassword().length() < 8)
            throw new ResponseStatusException(BAD_REQUEST, "Password must be at least 8 characters");

        PatientPortalAccount account = findByValidToken(dto.getToken());

        account.setPortalPasswordHash(passwordEncoder.encode(dto.getPassword()));
        account.setIsEmailVerified(true);
        account.setPortalAccessStatus("ACTIVE");
        account.setEmailVerificationToken(null);
        account.setTokenExpiresAt(null);
        portalAccountRepository.save(account);

        return Map.of("message", "Password set successfully. You can now log in.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // METHOD 3: Patient links an existing hospital record
    // ─────────────────────────────────────────────────────────────────────────

    @Transactional
    public Map<String, String> linkAccount(LinkAccountRequestDto dto) {
        if (dto.getEmail() == null || dto.getEmail().isBlank())
            throw new ResponseStatusException(BAD_REQUEST, "Email is required");

        // Search by phone number — most unique identifier available
        Optional<PatientRegistration> matchOpt =
            patientRegistrationRepository.findByMobileNumberAndNameIgnoreCase(dto.getPhone(), dto.getFullName());

        if (matchOpt.isEmpty())
            throw new ResponseStatusException(NOT_FOUND, "No matching patient record found. Please contact the hospital reception.");

        PatientRegistration patient = matchOpt.get();

        // Check if this patient already has portal access
        if (portalAccountRepository.findByPatientId(patient.getPatientId()).isPresent())
            throw new ResponseStatusException(CONFLICT, "A portal account already exists for this patient record. Please log in or use 'Forgot Password'.");

        // Check if the provided email is already in use by another patient
        if (portalAccountRepository.findByEmail(dto.getEmail()).isPresent())
            throw new ResponseStatusException(CONFLICT, "This email is already associated with another patient portal account.");

        // Update the patient's email in the registration record
        patient.setEmail(dto.getEmail());
        patientRegistrationRepository.save(patient);

        // Generate token for verify-and-set-password flow
        String token = UUID.randomUUID().toString();

        PatientPortalAccount account = new PatientPortalAccount();
        account.setPatientId(patient.getPatientId());
        account.setEmail(dto.getEmail());
        account.setPortalPasswordHash(null);
        account.setRegistrationMethod("LINKED");
        account.setPortalAccessStatus("PENDING_SETUP");
        account.setIsEmailVerified(false);
        account.setEmailVerificationToken(token);
        account.setTokenExpiresAt(LocalDateTime.now().plusHours(24));
        portalAccountRepository.save(account);

        sendEmail(dto.getEmail(), patient.getName(), "verify-and-set-password", token);

        return Map.of("message", "We found your hospital record! A verification email has been sent. Please check your inbox.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // METHOD 3 continuation: Patient verifies email AND sets password together
    // ─────────────────────────────────────────────────────────────────────────

    @Transactional
    public Map<String, String> verifyAndSetPassword(SetPasswordRequestDto dto) {
        if (dto.getPassword() == null || dto.getPassword().length() < 8)
            throw new ResponseStatusException(BAD_REQUEST, "Password must be at least 8 characters");

        PatientPortalAccount account = findByValidToken(dto.getToken());

        account.setPortalPasswordHash(passwordEncoder.encode(dto.getPassword()));
        account.setIsEmailVerified(true);
        account.setPortalAccessStatus("ACTIVE");
        account.setEmailVerificationToken(null);
        account.setTokenExpiresAt(null);
        portalAccountRepository.save(account);

        return Map.of("message", "Account activated successfully! You can now log in.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // SHARED LOGIN: All 3 methods converge here
    // ─────────────────────────────────────────────────────────────────────────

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

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public PatientPortalLoginResponseDto login(PatientPortalLoginRequestDto dto) {
        PatientPortalAccount account = portalAccountRepository.findByEmail(dto.getEmail())
            .orElse(null);

        if (account == null) {
            try {
                auditLogService.logAction(dto.getEmail(), "PATIENT", "LOGIN", "Patient Portal", "Failed patient login attempt: Invalid email or password", getIpAddress(), "FAILURE");
            } catch (Exception e) {
                log.error("Failed to log audit", e);
            }
            throw new ResponseStatusException(UNAUTHORIZED, "Invalid email or password");
        }

        // Check if locked
        if (account.getAccountLockedUntil() != null && LocalDateTime.now().isBefore(account.getAccountLockedUntil())) {
            try {
                auditLogService.logAction(dto.getEmail(), "PATIENT", "LOGIN", "Patient Portal", "Failed patient login attempt: Account locked", getIpAddress(), "FAILURE");
            } catch (Exception e) {
                log.error("Failed to log audit", e);
            }
            throw new ResponseStatusException(UNAUTHORIZED, "Account is temporarily locked. Please try again later or reset your password.");
        }

        if (!Boolean.TRUE.equals(account.getIsEmailVerified()))
            throw new ResponseStatusException(UNAUTHORIZED, "Please verify your email before logging in");

        if (!"ACTIVE".equals(account.getPortalAccessStatus()))
            throw new ResponseStatusException(UNAUTHORIZED, "Your account is not yet active. Please complete the setup from the email we sent you.");

        if (account.getPortalPasswordHash() == null ||
            !passwordEncoder.matches(dto.getPassword(), account.getPortalPasswordHash())) {
            
            // Handle failed attempt
            account.setFailedLoginAttempts(account.getFailedLoginAttempts() + 1);
            if (account.getFailedLoginAttempts() >= 3) {
                account.setAccountLockedUntil(LocalDateTime.now().plusMinutes(10));
                portalAccountRepository.save(account);
                try {
                    auditLogService.logAction(dto.getEmail(), "PATIENT", "LOGIN", "Patient Portal", "Failed patient login attempt: Account locked due to failed attempts", getIpAddress(), "FAILURE");
                } catch (Exception e) {
                    log.error("Failed to log audit", e);
                }
                throw new ResponseStatusException(UNAUTHORIZED, "Account locked for 10 minutes due to too many failed attempts.");
            } else if (account.getFailedLoginAttempts() == 2) {
                portalAccountRepository.save(account);
                try {
                    auditLogService.logAction(dto.getEmail(), "PATIENT", "LOGIN", "Patient Portal", "Failed patient login attempt: Invalid password", getIpAddress(), "FAILURE");
                } catch (Exception e) {
                    log.error("Failed to log audit", e);
                }
                throw new ResponseStatusException(UNAUTHORIZED, "Invalid email or password. Warning: 1 attempt left before account lock.");
            }
            portalAccountRepository.save(account);
            try {
                auditLogService.logAction(dto.getEmail(), "PATIENT", "LOGIN", "Patient Portal", "Failed patient login attempt: Invalid password", getIpAddress(), "FAILURE");
            } catch (Exception e) {
                log.error("Failed to log audit", e);
            }
            throw new ResponseStatusException(UNAUTHORIZED, "Invalid email or password");
        }

        // On success, reset attempts
        account.setFailedLoginAttempts(0);
        account.setAccountLockedUntil(null);

        // Get the patient's full name and profile picture from patient_registration
        PatientRegistration patient = patientRegistrationRepository.findByPatientId(account.getPatientId())
            .orElse(new PatientRegistration()); // Fallback
        String fullName = patient.getName() != null ? patient.getName() : "Patient";
        String profilePic = patient.getProfilePic();

        // Generate JWT with the patient's email as subject and PATIENT role
        String token = jwtUtil.generateToken(dto.getEmail(), "PATIENT");

        // Save active token
        account.setActiveJwtToken(token);
        portalAccountRepository.save(account);

        // Audit Log Success
        try {
            auditLogService.logAction(dto.getEmail(), "PATIENT", "LOGIN", "Patient Portal", "Patient logged in successfully", getIpAddress(), "SUCCESS");
        } catch (Exception e) {
            log.error("Failed to log audit success", e);
        }

        return new PatientPortalLoginResponseDto(token, "PATIENT", fullName, account.getEmail(), account.getPatientId(), profilePic);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // SECURITY: Forgot / Reset Password / Logout
    // ─────────────────────────────────────────────────────────────────────────

    @Transactional
    public Map<String, String> forgotPassword(ForgotPasswordRequestDto dto) {
        if (dto.getEmail() == null || dto.getEmail().isBlank())
            throw new ResponseStatusException(BAD_REQUEST, "Email is required");

        Optional<PatientPortalAccount> accountOpt = portalAccountRepository.findByEmail(dto.getEmail());
        if (accountOpt.isEmpty()) {
            // For security, do not reveal if the email exists or not.
            return Map.of("message", "If an account exists, a password reset link has been sent to your email.");
        }

        PatientPortalAccount account = accountOpt.get();
        String token = UUID.randomUUID().toString();
        account.setResetPasswordToken(token);
        account.setResetTokenExpiresAt(LocalDateTime.now().plusHours(1)); // 1 hour expiration
        portalAccountRepository.save(account);

        // Send email
        String fullName = patientRegistrationRepository.findByPatientId(account.getPatientId())
                .map(PatientRegistration::getName).orElse("Patient");
        sendEmail(account.getEmail(), fullName, "forgot-password", token);

        return Map.of("message", "If an account exists, a password reset link has been sent to your email.");
    }

    @Transactional
    public Map<String, String> resetPassword(ResetPasswordRequestDto dto) {
        if (dto.getToken() == null || dto.getToken().isBlank())
            throw new ResponseStatusException(BAD_REQUEST, "Invalid token");
        if (dto.getNewPassword() == null || dto.getNewPassword().length() < 8)
            throw new ResponseStatusException(BAD_REQUEST, "Password must be at least 8 characters");

        PatientPortalAccount account = portalAccountRepository.findByResetPasswordToken(dto.getToken())
            .orElseThrow(() -> new ResponseStatusException(BAD_REQUEST, "Invalid or expired password reset link."));

        if (account.getResetTokenExpiresAt() != null && LocalDateTime.now().isAfter(account.getResetTokenExpiresAt())) {
            throw new ResponseStatusException(BAD_REQUEST, "This password reset link has expired.");
        }

        // Set new password and unlock account
        account.setPortalPasswordHash(passwordEncoder.encode(dto.getNewPassword()));
        account.setResetPasswordToken(null);
        account.setResetTokenExpiresAt(null);
        account.setFailedLoginAttempts(0);
        account.setAccountLockedUntil(null);
        
        // Clear active sessions to force re-login on all devices
        account.setActiveJwtToken(null);
        
        portalAccountRepository.save(account);

        return Map.of("message", "Password reset successfully. You can now log in.");
    }

    // Changes the password of an already-authenticated patient. The email comes from
    // the JWT principal, never from the request body, so a patient can only change
    // their own password. Mirrors the staff flow in UserService.changePassword().
    @Transactional
    public Map<String, String> changePassword(String email, ChangePasswordRequestDto dto) {
        if (dto.getCurrentPassword() == null || dto.getCurrentPassword().isBlank())
            throw new ResponseStatusException(BAD_REQUEST, "Current password is required");
        if (dto.getNewPassword() == null || dto.getNewPassword().length() < 8)
            throw new ResponseStatusException(BAD_REQUEST, "Password must be at least 8 characters");

        PatientPortalAccount account = portalAccountRepository.findByEmail(email)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Patient account not found"));

        if (account.getPortalPasswordHash() == null || account.getPortalPasswordHash().isBlank())
            throw new ResponseStatusException(BAD_REQUEST, "No password has been set for this account yet.");

        if (!passwordEncoder.matches(dto.getCurrentPassword(), account.getPortalPasswordHash()))
            throw new ResponseStatusException(BAD_REQUEST, "Current password is incorrect");

        if (passwordEncoder.matches(dto.getNewPassword(), account.getPortalPasswordHash()))
            throw new ResponseStatusException(BAD_REQUEST, "New password must be different from the current password");

        account.setPortalPasswordHash(passwordEncoder.encode(dto.getNewPassword()));

        // Clear the active session so the change takes effect on every device,
        // exactly as resetPassword() does.
        account.setActiveJwtToken(null);

        portalAccountRepository.save(account);

        return Map.of("message", "Password changed successfully. Please log in again.");
    }

    @Transactional
    public void logout(String email) {
        portalAccountRepository.findByEmail(email).ifPresent(account -> {
            account.setActiveJwtToken(null);
            portalAccountRepository.save(account);
        });
    }

    @Transactional
    public void updateProfilePicture(String email, String base64Image) {
        PatientPortalAccount account = portalAccountRepository.findByEmail(email)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Patient account not found"));
            
        PatientRegistration patient = patientRegistrationRepository.findByPatientId(account.getPatientId())
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Patient registration not found"));
            
        patient.setProfilePic(base64Image);
        patientRegistrationRepository.save(patient);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Private helpers
    // ─────────────────────────────────────────────────────────────────────────

    // Finds a portal account by token and validates it hasn't expired
    private PatientPortalAccount findByValidToken(String token) {
        PatientPortalAccount account = portalAccountRepository.findByEmailVerificationToken(token)
            .orElseThrow(() -> new ResponseStatusException(BAD_REQUEST, "Invalid or expired verification link. Please request a new one."));

        if (account.getTokenExpiresAt() != null && LocalDateTime.now().isAfter(account.getTokenExpiresAt()))
            throw new ResponseStatusException(BAD_REQUEST, "This verification link has expired. Please request a new one.");

        return account;
    }

    // Calculates age in years from an ISO date string (e.g. "1990-05-14")
    private int calculateAge(String dob) {
        try {
            LocalDate birthDate = LocalDate.parse(dob, DateTimeFormatter.ISO_LOCAL_DATE);
            return Period.between(birthDate, LocalDate.now()).getYears();
        } catch (Exception e) {
            return 0;
        }
    }

    // Sends a branded HTML email for the given flow type
    private void sendEmail(String toEmail, String patientName, String flowType, String token) {
        try {
            String subject;
            String actionUrl;
            String actionLabel;
            String bodyHeading;
            String bodyText;

            switch (flowType) {
                case "verify" -> {
                    subject = "Verify your Healing Nest Care Patient Portal email";
                    actionUrl = frontendUrl + "/patient/verify-email?token=" + token;
                    actionLabel = "Verify My Email";
                    bodyHeading = "You're almost there!";
                    bodyText = "Thank you for registering with the Healing Nest Care Patient Portal. Please click the button below to verify your email address and activate your account.";
                }
                case "set-password" -> {
                    subject = "Set your Healing Nest Care Patient Portal password";
                    actionUrl = frontendUrl + "/patient/set-password?token=" + token;
                    actionLabel = "Set My Password";
                    bodyHeading = "Your patient portal account is ready!";
                    bodyText = "Your hospital has created a patient portal account for you. Click the button below to set your password and gain instant access to your health records, appointments, and more.";
                }
                case "verify-and-set-password" -> {
                    subject = "Complete your Healing Nest Care Patient Portal setup";
                    actionUrl = frontendUrl + "/patient/verify-and-set-password?token=" + token;
                    actionLabel = "Verify & Set Password";
                    bodyHeading = "We found your hospital record!";
                    bodyText = "We have matched your details with your hospital record. Click the button below to verify your email and set a password to activate your patient portal account.";
                }
                case "forgot-password" -> {
                    subject = "Reset your Healing Nest Care Patient Portal password";
                    actionUrl = frontendUrl + "/patient/reset-password?token=" + token;
                    actionLabel = "Reset Password";
                    bodyHeading = "Password Reset Request";
                    bodyText = "We received a request to reset your patient portal password. Click the button below to choose a new password. If you didn't request this, you can safely ignore this email.";
                }
                default -> throw new IllegalArgumentException("Unknown email flow: " + flowType);
            }

            String htmlBody = buildEmailHtml(patientName, bodyHeading, bodyText, actionUrl, actionLabel);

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

            log.info("Portal email [{}] sent to: {}", flowType, toEmail);
        } catch (MessagingException | java.io.UnsupportedEncodingException e) {
            log.error("Failed to send portal email to {}: {}", toEmail, e.getMessage());
            // Don't throw — registration is still valid even if email fails
        }
    }

    // Builds a clean, branded HTML email template
    private String buildEmailHtml(String patientName, String heading, String body, String actionUrl, String actionLabel) {
        String logoSrc = com.hms.Backend.util.EmailLogoUtil.getLogoDataUri();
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
                        <img src="%s" alt="Healing Nest Care Logo" style="width: 80px; height: auto; margin-bottom: 12px; background: white; padding: 8px; border-radius: 12px;" />
                        <h1 style="color:#ffffff;margin:0;font-size:22px;font-weight:700;letter-spacing:-0.5px;">Healing Nest Care</h1>
                        <p style="color:rgba(255,255,255,0.7);margin:6px 0 0;font-size:13px;">Patient Health Portal</p>
                      </td>
                    </tr>
                    <!-- Body -->
                    <tr>
                      <td style="padding:40px;">
                        <h2 style="color:#0f172a;font-size:20px;margin:0 0 8px;">%s</h2>
                        <p style="color:#64748b;font-size:15px;margin:0 0 20px;">Dear %s,</p>
                        <p style="color:#475569;font-size:15px;line-height:1.7;margin:0 0 32px;">%s</p>
                        <div style="text-align:center;margin:32px 0;">
                          <a href="%s" style="display:inline-block;background:#061E8A;color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:10px;font-size:15px;font-weight:600;letter-spacing:0.3px;">%s</a>
                        </div>
                        <p style="color:#94a3b8;font-size:13px;text-align:center;margin:0;">This link expires in 24 hours. If you didn't request this, you can safely ignore this email.</p>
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
            """.formatted(logoSrc, heading, patientName, body, actionUrl, actionLabel);
    }
}
