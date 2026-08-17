package com.hms.Backend.doctor.dto;

import lombok.Data;

import com.hms.Backend.doctor.model.PatientVisit;

import java.util.ArrayList;
import java.util.List;

// A comprehensive bundle of notes, prescriptions, and lab tests for one visit.
@Data
public class DoctorVisitDetailsDto {

    private PatientVisit visit;
    private String allergies;
    private String diagnosis;
    private List<DoctorVisitNoteDto> notes = new ArrayList<>();
    private List<DoctorVisitPrescriptionSummaryDto> prescriptions = new ArrayList<>();
    private List<DoctorVisitLabRequestSummaryDto> requestedTests = new ArrayList<>();
    private List<DoctorReferralDto> referrals = new ArrayList<>();
    private List<com.hms.Backend.doctor.model.InpatientHistory> inpatientHistory = new ArrayList<>();
















}
