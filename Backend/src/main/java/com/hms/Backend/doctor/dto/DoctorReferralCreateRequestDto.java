package com.hms.Backend.doctor.dto;

public class DoctorReferralCreateRequestDto {

    private String patientCode;
    private String patientName;
    private String toDoctorCode;
    private String notes;
    private Long visitId;

    public String getPatientCode() {
        return patientCode;
    }

    public void setPatientCode(String patientCode) {
        this.patientCode = patientCode;
    }

    public String getPatientName() {
        return patientName;
    }

    public void setPatientName(String patientName) {
        this.patientName = patientName;
    }

    public String getToDoctorCode() {
        return toDoctorCode;
    }

    public void setToDoctorCode(String toDoctorCode) {
        this.toDoctorCode = toDoctorCode;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public Long getVisitId() {
        return visitId;
    }

    public void setVisitId(Long visitId) {
        this.visitId = visitId;
    }
}
