package com.hms.Backend.admin.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

@Entity
@Table(name = "doctors", schema = "public")
@Data
public class Doctor {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "doctor_id", unique = true, nullable = false)
  private String doctorId; // e.g., HMS-DOC-001

  @Column(nullable = false)
  private String name;

  @Column(nullable = false, unique = true)
  private String nic;

  @Column(nullable = false)
  private String dob;

  @Column(nullable = false)
  private String phoneCode;

  @Column(nullable = false)
  private String phone;

  @Column(nullable = false, unique = true)
  private String email;

  @Column(nullable = false)
  private String specialization;

  @Column(name = "license_number", nullable = false, unique = true)
  private String licenseNumber;

  @Column(name = "profile_pic", columnDefinition = "TEXT")
  private String profilePic;

  @Column(name = "nic_image", columnDefinition = "TEXT")
  private String nicImage;

  @Column(nullable = false)
  private String status = "Available"; // "Available" or "Unavailable"

  @Column
  private String qualifications;

  @Column(columnDefinition = "TEXT")
  private String bio;

  @Column
  private String wardNumber;

  @Column(columnDefinition = "TEXT")
  private String scheduleGuidelines;

  @Column(name = "created_at", nullable = true, updatable = false)
  private java.time.LocalDateTime createdAt = java.time.LocalDateTime.now();
}
