package com.hms.Backend.lab.model;

import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import com.hms.Backend.lab.model.enums.SampleType;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "samples")
@Data
@NoArgsConstructor
public class Sample {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private SampleType sampleType;

    @Column(nullable = false, unique = true, length = 120)
    private String barcodeNumber;

    @Column(nullable = false, length = 40)
    private String status; // PENDING, COLLECTED, SENT_TO_MACHINE, PROCESSED

    @OneToOne
    @JoinColumn(name = "request_item_id", nullable = false)
    private DoctorLabRequestItem requestItem;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    private LocalDateTime collectedAt;

    private LocalDateTime sentToMachineAt;

    @PrePersist
    public void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = "PENDING";
        }
    }
}
