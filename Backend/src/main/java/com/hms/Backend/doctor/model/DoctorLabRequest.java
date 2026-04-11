package com.hms.Backend.doctor.model;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.hms.Backend.doctor.model.enums.LabRequestStatus;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "doctor_lab_requests")
@Data
@NoArgsConstructor
public class DoctorLabRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "doctor_id", nullable = false)
    private Long doctorId;

    @Column(name = "patient_id", nullable = false, length = 60)
    private String patientId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private LabRequestStatus status;

    @Column(unique = true, length = 120)
    private String clientRequestId;

    @Column(length = 2000)
    private String notes;

    @Column(name = "sent_to_lab_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "request", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DoctorLabRequestItem> items = new ArrayList<>();

    @PrePersist
    public void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.status == null) {
            this.status = LabRequestStatus.PENDING;
        }
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public void addItem(DoctorLabRequestItem item) {
        item.setRequest(this);
        this.items.add(item);
    }
}
