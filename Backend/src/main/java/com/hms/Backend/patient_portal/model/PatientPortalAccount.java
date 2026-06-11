package com.hms.Backend.patient_portal.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

// Stores portal credentials and status for patient portal access.
// Kept separate from the 'users' table to isolate staff and patient authentication.
@Entity
@Table(name = "patient_portal_accounts")
@Getter
@Setter
public class PatientPortalAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Links to patient_registration.patient_id (not the NIC — the HMS ID like "HMS1")
    @Column(name = "patient_id", unique = true, nullable = false)
    private String patientId;

    @Column(nullable = false, unique = true)
    private String email;

    // BCrypt-hashed password. Null until patient sets it (Methods 2 & 3).
    @Column(name = "portal_password_hash")
    private String portalPasswordHash;

    // How this account was created: SELF_REGISTER | RECEPTIONIST | LINKED
    @Column(name = "registration_method", nullable = false, length = 30)
    private String registrationMethod;

    // Current access state: PENDING_SETUP | ACTIVE
    @Column(name = "portal_access_status", nullable = false, length = 20)
    private String portalAccessStatus;

    // True once patient clicks the email verification link
    @Column(name = "is_email_verified", nullable = false)
    private Boolean isEmailVerified = false;

    // UUID token stored during pending email verification / password setup
    @Column(name = "email_verification_token")
    private String emailVerificationToken;

    // When the above token expires (24 hours from generation)
    @Column(name = "token_expires_at")
    private LocalDateTime tokenExpiresAt;

    // SECURITY: Limit login attempts
    @Column(name = "failed_login_attempts", columnDefinition = "integer default 0", nullable = false)
    private Integer failedLoginAttempts = 0;

    @Column(name = "account_locked_until")
    private LocalDateTime accountLockedUntil;

    // SECURITY: Prevent multiple logins
    @Column(name = "active_jwt_token", length = 512)
    private String activeJwtToken;

    // SECURITY: Forgot / Reset Password
    @Column(name = "reset_password_token")
    private String resetPasswordToken;

    @Column(name = "reset_token_expires_at")
    private LocalDateTime resetTokenExpiresAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
