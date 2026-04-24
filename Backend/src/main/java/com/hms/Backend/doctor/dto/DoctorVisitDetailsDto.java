package com.hms.Backend.doctor.dto;

import com.hms.Backend.doctor.model.PatientVisit;

import java.util.ArrayList;
import java.util.List;

public class DoctorVisitDetailsDto {

    private PatientVisit visit;
    private String diagnosis;
    private List<DoctorVisitNoteDto> notes = new ArrayList<>();
    private List<DoctorVisitPrescriptionSummaryDto> prescriptions = new ArrayList<>();
    private List<DoctorVisitLabRequestSummaryDto> requestedTests = new ArrayList<>();
    private List<DoctorReferralDto> referrals = new ArrayList<>();

    public PatientVisit getVisit() {
        return visit;
    }

    public void setVisit(PatientVisit visit) {
        this.visit = visit;
    }

    public String getDiagnosis() {
        return diagnosis;
    }

    public void setDiagnosis(String diagnosis) {
        this.diagnosis = diagnosis;
    }

    public List<DoctorVisitNoteDto> getNotes() {
        return notes;
    }

    public void setNotes(List<DoctorVisitNoteDto> notes) {
        this.notes = notes;
    }

    public List<DoctorVisitPrescriptionSummaryDto> getPrescriptions() {
        return prescriptions;
    }

    public void setPrescriptions(List<DoctorVisitPrescriptionSummaryDto> prescriptions) {
        this.prescriptions = prescriptions;
    }

    public List<DoctorVisitLabRequestSummaryDto> getRequestedTests() {
        return requestedTests;
    }

    public void setRequestedTests(List<DoctorVisitLabRequestSummaryDto> requestedTests) {
        this.requestedTests = requestedTests;
    }

    public List<DoctorReferralDto> getReferrals() {
        return referrals;
    }

    public void setReferrals(List<DoctorReferralDto> referrals) {
        this.referrals = referrals;
    }
}
