package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "password_policies")
@Data
public class PasswordPolicy {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private int minLength = 8;
    private boolean requireUppercase = true;
    private boolean requireLowercase = true;
    private boolean requireNumbers = true;
    private boolean requireSpecialChars = true;
    @Column(name = "session_timeout_minutes", nullable = false, columnDefinition = "integer default 30")
    private int sessionTimeoutMinutes = 30;

    // We can have multiple policies maybe, but for now we'll just use the first/active one.
    private boolean active = true;
}
