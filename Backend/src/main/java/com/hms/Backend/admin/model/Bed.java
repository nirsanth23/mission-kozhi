package com.hms.Backend.admin.model;

import jakarta.persistence.*;

@Entity
@Table(name = "beds")
public class Bed {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "bed_number", nullable = false)
    private int bedNumber;

    @Column(name = "patient_name")
    private String patientName;

    @Column(name = "doctor_id", length = 80)
    private String doctorId;

    @Column(name = "doctor_name")
    private String doctorName;

    @Column(nullable = false)
    private String status = "Available";

    @Column(name = "ward_unit", nullable = false)
    private String wardUnit;

    @Column(name = "room_type")
    private String roomType = "General"; // General, Semi-Private, Private

    @Column(name = "room_category")
    private String roomCategory = "Inpatient"; // Inpatient, OPD, Dressing, Injection, Consultant

    // Constructors
    public Bed() {}

    public Bed(int bedNumber, String patientName, String status, String wardUnit) {
        this.bedNumber = bedNumber;
        this.patientName = patientName;
        this.status = status;
        this.wardUnit = wardUnit;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public int getBedNumber() { return bedNumber; }
    public void setBedNumber(int bedNumber) { this.bedNumber = bedNumber; }

    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }

    public String getDoctorId() { return doctorId; }
    public void setDoctorId(String doctorId) { this.doctorId = doctorId; }

    public String getDoctorName() { return doctorName; }
    public void setDoctorName(String doctorName) { this.doctorName = doctorName; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getWardUnit() { return wardUnit; }
    public void setWardUnit(String wardUnit) { this.wardUnit = wardUnit; }

    public String getRoomType() { return roomType; }
    public void setRoomType(String roomType) { this.roomType = roomType; }

    public String getRoomCategory() { return roomCategory; }
    public void setRoomCategory(String roomCategory) { this.roomCategory = roomCategory; }
}
