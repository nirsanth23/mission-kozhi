package com.hms.Backend.receptionist.model;

import jakarta.persistence.*;

@Entity
@Table(name = "patient_appointment")
public class PatientAppointment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String patientId;
    private String doctorName;
    private String patientName;
    private String appointmentDate;
    private String appointmentTime;
    
    @Column(length = 1000)
    private String note;
    
    private String status;
    private String bookingVia;
    private Integer appointmentNo;
    private Boolean arrived;

    public PatientAppointment() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    
    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getDoctorName() { return doctorName; }
    public void setDoctorName(String doctorName) { this.doctorName = doctorName; }

    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }

    public String getAppointmentDate() { return appointmentDate; }
    public void setAppointmentDate(String appointmentDate) { this.appointmentDate = appointmentDate; }

    public String getAppointmentTime() { return appointmentTime; }
    public void setAppointmentTime(String appointmentTime) { this.appointmentTime = appointmentTime; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getBookingVia() { return bookingVia; }
    public void setBookingVia(String bookingVia) { this.bookingVia = bookingVia; }

    public Integer getAppointmentNo() { return appointmentNo; }
    public void setAppointmentNo(Integer appointmentNo) { this.appointmentNo = appointmentNo; }

    public Boolean getArrived() { return arrived; }
    public void setArrived(Boolean arrived) { this.arrived = arrived; }
}
