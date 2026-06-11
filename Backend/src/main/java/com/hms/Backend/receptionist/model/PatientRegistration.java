package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Column;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;

@Entity
@Table(name = "patient_registration")
@Getter
@Setter
public class PatientRegistration {

    @Id
    @Pattern(regexp = "^(\\d{12}|\\d{9}[Vv])$", message = "NIC must be 12 numbers or 9 numbers ending in 'V'")
    private String nic;
    
    @jakarta.persistence.Column(unique = true)
    private String patientId;

    private String name;

    @Email(message = "Enter a valid email")
    private String email;

    @Pattern(regexp = "^\\d{10}$", message = "Mobile number must be exactly 10 digits")
    private String mobileNumber;
    private String address;
    private String gender;
    private Integer age;
    private String allergies;
    private String emergencyContact;
    private String emergencyName;
    private String emergencyRelationship;

    @Column(columnDefinition = "TEXT")
    private String profilePic;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    // Constructors
    public PatientRegistration() {
    }

    // Getters and Setters































}
