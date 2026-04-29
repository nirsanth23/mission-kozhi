package com.hms.Backend.doctor.dto;

public class DoctorConsultationVisitCreateRequestDto {

    private String patientCode;
    private String doctorCode;

    public String getPatientCode() {
        return patientCode;
    }

    public void setPatientCode(String patientCode) {
        this.patientCode = patientCode;
    }

    public String getDoctorCode() {
        return doctorCode;
    }

    public void setDoctorCode(String doctorCode) {
        this.doctorCode = doctorCode;
    }
}
