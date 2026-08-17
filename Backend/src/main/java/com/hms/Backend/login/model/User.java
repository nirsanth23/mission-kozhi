package com.hms.Backend.login.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

//User table database
@Entity
@Table(name = "users", schema = "public")
@Data
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private String role; // e.g. "LAB_TECHNICIAN", "DOCTOR"

    @Column(name = "full_name")
    private String fullName;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(nullable = true)
    private Boolean firstLogin = true;

    @Column(name = "last_login_at")
    private java.time.LocalDateTime lastLoginAt;

    // ── Staff forgot-password / reset-password ──────────────────────────────
    @Column(name = "reset_password_token")
    private String resetPasswordToken;

    @Column(name = "reset_token_expires_at")
    private java.time.LocalDateTime resetTokenExpiresAt;

    // ── Server-side token revocation ────────────────────────────────────────
    @Column(name = "active_jwt_token", length = 1024)
    private String activeJwtToken;

    // ── Account lockout ──────────────────────────────────────────────────────
    @Column(name = "failed_login_attempts", nullable = false, columnDefinition = "integer default 0")
    private int failedLoginAttempts = 0;

    @Column(name = "locked_until")
    private java.time.LocalDateTime lockedUntil;

    // ── MFA State ────────────────────────────────────────────────────────────
    @Column(name = "mfa_enabled", nullable = false, columnDefinition = "boolean default false")
    private boolean mfaEnabled = false;

    @Column(name = "mfa_failed_attempts", nullable = false, columnDefinition = "integer default 0")
    private Integer mfaFailedAttempts = 0;

    @Column(name = "mfa_locked_until")
    private java.time.LocalDateTime mfaLockedUntil;

    // When an admin explicitly turns OFF MFA for a specific user whose role is org-enforced,
    // this flag exempts that user from the global policy (e.g. "lost phone" exception).
    @Column(name = "mfa_exempt", nullable = false, columnDefinition = "boolean default false")
    private boolean mfaExempt = false;

    @Column(name = "mfa_code")
    private String mfaCode;

    @Column(name = "mfa_code_expires_at")
    private java.time.LocalDateTime mfaCodeExpiresAt;
}