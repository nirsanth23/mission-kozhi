package com.hms.Backend.nurse.dto;

import lombok.Data;

@Data
public class NursePatientResponseDto {
    private String id;
    private String patientId;
    private String patientName;
    private String age;
    private String gender;
    private String diagnosis;
    private String room;
    private String bed;
    private String status;
    private String admissionDate;
    private String dischargeDate;
    private String shiftLabel;
    private String lastVitalsTime;
    private VitalsDto vitals;

    @Data
    public static class VitalsDto {
        private String hr;
        private String bp;
        private String spo2;
    }
}
