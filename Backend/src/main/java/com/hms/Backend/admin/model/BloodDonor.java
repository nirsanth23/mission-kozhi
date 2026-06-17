package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "admin_blood_donors")
@Getter
@Setter
@NoArgsConstructor
public class BloodDonor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "donor_id", nullable = false, unique = true, length = 50)
    private String donorId;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(name = "national_id", nullable = false, length = 50)
    private String nationalId;

    @Column(name = "date_of_birth", nullable = false, length = 20)
    private String dateOfBirth;

    @Column(nullable = false, length = 50)
    private String phone;

    @Column(name = "blood_group", nullable = false, length = 10)
    private String bloodGroup;

    @Column(name = "donor_type", nullable = false, length = 50)
    private String donorType; // Voluntary, Exchange, Directed

    @Column(name = "total_donations", nullable = false)
    private Integer totalDonations = 0;

    @Column(nullable = false, length = 50)
    private String status = "Eligible"; // Eligible, Deferred, Ineligible

    @Column(name = "last_donated", nullable = false, length = 50)
    private String lastDonated = "Never";

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    public void touchUpdatedAt() {
        this.updatedAt = LocalDateTime.now();
    }
}
