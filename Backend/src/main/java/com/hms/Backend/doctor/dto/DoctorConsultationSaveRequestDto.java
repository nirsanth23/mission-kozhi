package com.hms.Backend.doctor.dto;

public class DoctorConsultationSaveRequestDto {

    private String diagnosis;
    private String status;

    public String getDiagnosis() {
        return diagnosis;
    }

    public void setDiagnosis(String diagnosis) {
        this.diagnosis = diagnosis;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
