package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "nurses")
@Data
public class Nurse {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "nurse_id", unique = true, nullable = false)
  private String nurseId; // e.g., HMS-NUR-001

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

  @Column(name = "profile_pic")
  private String profilePic;

  @Column(name = "nic_image")
  private String nicImage;

  @Column(nullable = false)
  private String status = "Available";

  @Column(name = "ward_number")
  private String wardNumber;

  @Column(name = "nurse_type", nullable = false)
  private String nurseType = "Normal Nurse";

  @Column(name = "created_at", nullable = true, updatable = false)
  private java.time.LocalDateTime createdAt = java.time.LocalDateTime.now();
}
