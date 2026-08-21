package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "opd_appointments")
@Getter
@Setter
public class OpdAppointment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", length = 100)
    private String patientId;

    @Column(name = "appointment_id", length = 50)
    private String appointmentId;

    @Column(name = "patient_name", nullable = false, length = 150)
    private String patientName;

    @Column(name = "doctor_name", length = 150)
    private String doctorName = "OPD Doctor";

    @Column(name = "date", nullable = false, length = 50)
    private String date;

    @Column(name = "appointment_no", length = 50)
    private String appointmentNo;

    @Column(name = "purpose_of_visit", length = 500)
    private String purposeOfVisit;

    @Column(name = "room_no", length = 100)
    private String roomNo;

    @Column(name = "total_payment", precision = 10, scale = 2)
    private BigDecimal totalPayment;

    @Column(name = "payment_status", length = 50)
    private String paymentStatus = "Pending";

    @Column(name = "payment_method", length = 50)
    private String paymentMethod = "Cash";

    @Column(name = "status", length = 50)
    private String status = "Scheduled";

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();
}
