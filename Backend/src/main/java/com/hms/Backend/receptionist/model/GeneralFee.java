package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "receptionist_generalfee")
@Getter
@Setter
public class GeneralFee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String invoiceId;
    private String patientId;
    private String patientName;
    private String doctorName;
    private String department;
    private String date;
    private BigDecimal totalAmount;
    private String status;
    private String paidDate; // YYYY-MM-DD — set when status changes to Paid
    private Integer appointmentNo;
    private String time;
































}
