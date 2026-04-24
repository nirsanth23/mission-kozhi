package com.hms.Backend.doctor.dto;

import java.util.ArrayList;
import java.util.List;

public class DoctorLabRequestCreateRequestDto {

    private String clientRequestId;
    private String doctorCode;
    private String doctorName;
    private String patientCode;
    private String patientName;
    private String notes;
    private Long visitId;
    private List<DoctorLabRequestItemRequestDto> items = new ArrayList<>();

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

    public String getDoctorName() {
        return doctorName;
    }

    public void setDoctorName(String doctorName) {
        this.doctorName = doctorName;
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

    public List<DoctorLabRequestItemRequestDto> getItems() {
        return items;
    }

    public void setItems(List<DoctorLabRequestItemRequestDto> items) {
        this.items = items;
    }
}
