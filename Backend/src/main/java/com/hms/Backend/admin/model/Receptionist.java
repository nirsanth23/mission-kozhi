package com.hms.Backend.admin.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

@Entity
@Table(name = "receptionists", schema = "public")
@Data
public class Receptionist {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "receptionist_id", unique = true, nullable = false)
  private String receptionistId; // e.g., HMS-REC-001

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

  @Column(name = "profile_pic", columnDefinition = "TEXT")
  private String profilePic;

  @Column(name = "nic_image", columnDefinition = "TEXT")
  private String nicImage;

  @Column(nullable = false)
  private String status = "Available";

  @Column(name = "created_at", nullable = true, updatable = false)
  private java.time.LocalDateTime createdAt = java.time.LocalDateTime.now();
}
