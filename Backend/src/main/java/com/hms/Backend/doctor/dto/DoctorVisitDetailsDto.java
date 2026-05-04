package com.hms.Backend.doctor.dto;

import lombok.Data;

import com.hms.Backend.doctor.model.PatientVisit;

import java.util.ArrayList;
import java.util.List;

@Data
public class DoctorVisitDetailsDto {

    private PatientVisit visit;
    private String diagnosis;
    private List<DoctorVisitNoteDto> notes = new ArrayList<>();
    private List<DoctorVisitPrescriptionSummaryDto> prescriptions = new ArrayList<>();
    private List<DoctorVisitLabRequestSummaryDto> requestedTests = new ArrayList<>();
    private List<DoctorReferralDto> referrals = new ArrayList<>();
















}
