package com.hms.Backend.login.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "users")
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
}