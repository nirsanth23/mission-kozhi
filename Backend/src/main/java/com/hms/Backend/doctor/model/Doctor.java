package com.hms.Backend.doctor.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "doctors")
@Data
public class Doctor {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private String name;

  @Column(name = "doctor_id", unique = true, nullable = false)
  private String doctorId;

  @Column(nullable = false)
  private String department;

  @Column(nullable = false)
  private String phone;

  @Column(nullable = false)
  private String status = "Available"; // "Available" or "Unavailable"
}
