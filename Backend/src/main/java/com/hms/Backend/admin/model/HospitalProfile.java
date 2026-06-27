package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "hospital_profiles")
@Getter
@Setter
public class HospitalProfile {

    @Id
    private Long id;

    @Column(nullable = false, length = 150)
    private String hospitalName;

    @Column(nullable = false, length = 80)
    private String licenseNumber;

    @Column(nullable = false, length = 80)
    private String taxInfo;

    @Column(nullable = false, length = 500)
    private String address;

    @Column(nullable = false, length = 1000)
    private String description;

    @Column(columnDefinition = "TEXT")
    private String logoUrl;

    @Column(length = 50)
    private String phone;

    @Column(length = 150)
    private String email;

    @Column(length = 150)
    private String website;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    public HospitalProfile() {
    }






















    @PrePersist
    @PreUpdate
    public void touchUpdatedAt() {
        this.updatedAt = LocalDateTime.now();
    }
}
