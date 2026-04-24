package com.hms.Backend.doctor.dto;

import java.util.ArrayList;
import java.util.List;

public class DoctorPrescriptionCreateRequestDto {

    private String clientRequestId;
    private String doctorCode;
    private String patientCode;
    private String patientName;
    private String doctorName;
    private String notes;
    private Long visitId;
    private List<DoctorPrescriptionItemRequestDto> items = new ArrayList<>();

    public DoctorPrescriptionCreateRequestDto() {
    }

    public String getClientRequestId() {
        return clientRequestId;
    }

    public void setClientRequestId(String clientRequestId) {
        this.clientRequestId = clientRequestId;
    }

    public String getDoctorCode() {
        return doctorCode;
    }

    public void setDoctorCode(String doctorCode) {
        this.doctorCode = doctorCode;
    }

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

    public String getDoctorName() {
        return doctorName;
    }

    public void setDoctorName(String doctorName) {
        this.doctorName = doctorName;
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

    public List<DoctorPrescriptionItemRequestDto> getItems() {
        return items;
    }

    public void setItems(List<DoctorPrescriptionItemRequestDto> items) {
        this.items = items;
    }
}
