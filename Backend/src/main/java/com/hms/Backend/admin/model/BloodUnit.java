package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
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
@Table(name = "admin_blood_units")
@Getter
@Setter
@NoArgsConstructor
public class BloodUnit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "unit_id", nullable = false, unique = true, length = 50)
    private String unitId;

    @Column(name = "blood_group", nullable = false, length = 10)
    private String bloodGroup;

    @Column(name = "component_type", nullable = false, length = 100)
    private String componentType;

    @Column(name = "donor_id", nullable = false, length = 50)
    private String donorId;

    @Column(name = "donor_name", nullable = false, length = 150)
    private String donorName;

    @Column(name = "collection_date", nullable = false)
    private LocalDate collectionDate;

    @Column(name = "expiration_date", nullable = false)
    private LocalDate expirationDate;

    @Column(nullable = false)
    private Integer quantity; // in ml

    @Column(nullable = false)
    private Double temperature; // storage temp in C

    @Column(name = "storage_location", nullable = false, length = 100)
    private String storageLocation;

    @Column(name = "test_status", nullable = false, length = 50)
    private String testStatus = "Pending";

    @Column(nullable = false, length = 50)
    private String status = "Available"; // Available, Quarantined, Discarded

    @Column(columnDefinition = "TEXT")
    private String remarks;

    private Boolean deleted = false;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    public void touchUpdatedAt() {
        this.updatedAt = LocalDateTime.now();
    }
}
