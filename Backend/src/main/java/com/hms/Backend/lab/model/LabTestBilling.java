package com.hms.Backend.lab.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "lab_test_billings")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LabTestBilling {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String patientCode;

    @Column(nullable = false)
    private String patientName;

    @Column(nullable = false)
    private String doctorName;

    @Column(nullable = false)
    private String testCode;

    @Column(nullable = false)
    private String testName;

    @Column(nullable = false)
    private String labCategory;

    @Column(nullable = false)
    private String technicianName;

    @Column(nullable = false)
    private BigDecimal amount;

    @Column(nullable = false)
    private String status; // PENDING, PAID

    @Column(nullable = false)
    private LocalDateTime billingDate;

    private Long requestId; // Reference to the original lab request item ID

    private String paidDate; // YYYY-MM-DD — set when status changes to Paid
}
