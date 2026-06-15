package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "receptionist_emergencies")
@Getter
@Setter
public class Emergency {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_name", nullable = false)
    private String patientName;

    @Column(name = "doctor_name", nullable = false)
    private String doctorName;

    @Column(nullable = false)
    private String date;

    @Column(nullable = false)
    private String time;

    @Column(name = "bed_number")
    private String bedNumber;

    @Column(nullable = false)
    private String status = "CONFIRMED";

    @Column(name = "case_number")
    private String caseNumber;

    @Column(name = "triage_category")
    private String triageCategory;

    @Column(name = "patient_id")
    private String patientId;

    @Column(name = "primary_complaint")
    private String primaryComplaint;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Emergency() {}

    public Emergency(String patientName, String doctorName, String date, String time, String bedNumber, String status) {
        this.patientName = patientName;
        this.doctorName = doctorName;
        this.date = date;
        this.time = time;
        this.bedNumber = bedNumber;
        this.status = status;
    }
}
