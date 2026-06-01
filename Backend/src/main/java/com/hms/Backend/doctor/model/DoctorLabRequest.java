package com.hms.Backend.doctor.model;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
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

    @Column(nullable = false, length = 60)
    private String doctorCode;

    @Column(nullable = false, length = 180)
    private String doctorName;

    @Column(nullable = false, length = 60)
    private String patientCode;

    @Column(nullable = false, length = 180)
    private String patientName;

    @Column(nullable = false, length = 40)
    private String status;

    @Column(unique = true, length = 120)
    private String clientRequestId;

    @Column(length = 2000)
    private String notes;

    @Column(nullable = false)
    private LocalDateTime sentToLabAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "visit_id")
    private Long visitId;

    @OneToMany(mappedBy = "request", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DoctorLabRequestItem> items = new ArrayList<>();

    @PrePersist
    @PreUpdate
    public void touchUpdatedAt() {
        this.updatedAt = LocalDateTime.now();
        if (this.status == null || this.status.isBlank()) {
            this.status = "SENT_TO_LAB";
        }
        if (this.sentToLabAt == null) {
            this.sentToLabAt = LocalDateTime.now();
        }
    }

    public void addItem(DoctorLabRequestItem item) {
        item.setRequest(this);
        this.items.add(item);
    }
}
