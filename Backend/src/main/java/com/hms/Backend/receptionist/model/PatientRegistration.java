package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Column;
import jakarta.persistence.Transient;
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
    @Column(name = "nic", nullable = false)
    private String nic;

    @Column(name = "patient_id")
    private String patientId;

    private String name;

    @Email(message = "Enter a valid email")
    private String email;

    @Pattern(regexp = "^\\d{10}$", message = "Mobile number must be exactly 10 digits")
    private String mobileNumber;
    private String address;
    private String gender;
    private Integer age;
    private String emergencyContact;
    private String emergencyName;
    private String emergencyRelationship;

    private String dob;
    private String insuranceProvider;
    private String insurancePolicyNumber;
    private String insuranceCoverageType;
    private String category;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public String getNic() {
        return this.nic;
    }

    public void setNic(String nic) {
        this.nic = nic;
    }

    @Transient
    public String getAllergies() {
        return "";
    }

    public void setAllergies(String allergies) {
    }

    @Transient
    public String getProfilePic() {
        return "";
    }

    public void setProfilePic(String profilePic) {
    }

    // Constructors
    public PatientRegistration() {
    }
}
