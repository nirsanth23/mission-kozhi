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
}