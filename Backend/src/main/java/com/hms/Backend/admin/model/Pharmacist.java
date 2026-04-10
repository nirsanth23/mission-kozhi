package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "pharmacists")
@Data
public class Pharmacist {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "pharmacist_id", unique = true, nullable = false)
  private String pharmacistId; // e.g., HMS-PHR-001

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

  @Column(name = "license_number", nullable = false, unique = true)
  private String licenseNumber;

  @Column(name = "profile_pic", length = 500)
  private String profilePic;

  @Column(name = "license_pic", length = 500)
  private String licensePic;

  @Column(nullable = false)
  private String status = "Available";
}
