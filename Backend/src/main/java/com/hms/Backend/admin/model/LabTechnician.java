package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "lab_technicians")
@Data
public class LabTechnician {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "lab_tech_id", unique = true, nullable = false)
  private String labTechId; // e.g., HMS-LAB-001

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
  private String assignedLab;

  @Column(name = "profile_pic", columnDefinition = "TEXT")
  private String profilePic;

  @Column(name = "nic_image", columnDefinition = "TEXT")
  private String nicImage;

  @Column(nullable = false)
  private String status = "Available";

  @Column(name = "signature_image", columnDefinition = "TEXT")
  private String signatureImage; // base64 or file path/URL stored here

  @Column(name = "created_at", nullable = true, updatable = false)
  private java.time.LocalDateTime createdAt = java.time.LocalDateTime.now();
}
