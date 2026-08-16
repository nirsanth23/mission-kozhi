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

    @Column(name = "mfa_enabled_globally", nullable = false, columnDefinition = "boolean default false")
    private boolean mfaEnabledGlobally = false;

    @Column(name = "mfa_enforced_roles", nullable = false, columnDefinition = "varchar(255) default ''")
    private String mfaEnforcedRoles = "";

    @Column(name = "mfa_method", nullable = false, columnDefinition = "varchar(255) default 'EMAIL'")
    private String mfaMethod = "EMAIL";

    @Column(name = "mfa_code_expiry_minutes", nullable = false, columnDefinition = "integer default 10")
    private int mfaCodeExpiryMinutes = 10;

    @Column(name = "trusted_device_days", nullable = false, columnDefinition = "integer default 14")
    private int trustedDeviceDays = 14;

    // We can have multiple policies maybe, but for now we'll just use the first/active one.
    private boolean active = true;
}
