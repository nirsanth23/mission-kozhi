package com.hms.Backend.admin.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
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

  // Store profile images as data URLs or long URLs; use TEXT to avoid truncation of base64 payloads.
  @Column(name = "profile_pic", columnDefinition = "TEXT")
  private String profilePic;

  @Column(name = "nic_image", length = 500)
  private String nicImage;

  @Column(nullable = false)
  private String status = "Available";

  @Column(name = "notif_stock_alerts", nullable = false)
  private Boolean notifStockAlerts = true;

  @Column(name = "notif_prescription_queue", nullable = false)
  private Boolean notifPrescriptionQueue = true;

  @Column(name = "notif_sound", nullable = false)
  private Boolean notifSound = false;

  @Column(name = "session_timeout", nullable = false)
  private Integer sessionTimeout = 30;

  @Column(name = "two_factor", nullable = false)
  private Boolean twoFactor = false;

  @Column(name = "read_notification_ids", length = 4000)
  private String readNotificationIds;

  @Column(name = "created_at", nullable = true, updatable = false)
  private java.time.LocalDateTime createdAt = java.time.LocalDateTime.now();
}
