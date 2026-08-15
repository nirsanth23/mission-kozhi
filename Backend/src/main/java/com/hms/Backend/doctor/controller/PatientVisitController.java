package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.dto.DoctorConsultationSaveRequestDto;
import com.hms.Backend.doctor.dto.DoctorConsultationVisitCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorVisitDetailsDto;
import com.hms.Backend.doctor.dto.DoctorVisitNoteCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorVisitNoteDto;
import com.hms.Backend.doctor.model.DoctorVisitNote;
import com.hms.Backend.doctor.model.PatientVisit;
import com.hms.Backend.doctor.service.PatientVisitService;
import com.hms.Backend.doctor.service.PatientTimelineService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Provides external API access to retrieve the complete history of patient visits.
@RestController
@RequestMapping("/api/doctor/patient-visits")
@RequiredArgsConstructor
public class PatientVisitController {

    private final PatientVisitService patientVisitService;
    private final PatientTimelineService patientTimelineService;

    // Retrieves the complete history of hospital visits for a specific patient
    @GetMapping("/patient/{patientCode}")
    public List<PatientVisit> getPatientVisits(@PathVariable String patientCode) {
        return patientVisitService.getPatientVisits(patientCode);
    }

    // Grabs a list of all the visits handled by a specific doctor
    @GetMapping("/doctor/{doctorCode}")
    public List<PatientVisit> getDoctorVisits(@PathVariable String doctorCode) {
        return patientVisitService.getDoctorVisits(doctorCode);
    }

    // Looks up the specific consultation history between a chosen doctor and patient
    @GetMapping("/patient/{patientCode}/doctor/{doctorCode}")
    public List<PatientVisit> getPatientDoctorVisits(
            @PathVariable String patientCode,
            @PathVariable String doctorCode) {
        return patientVisitService.getPatientDoctorVisits(patientCode, doctorCode);
    }

    // Sets up a brand new consultation session when a doctor starts seeing a patient
    @PostMapping("/consultation")
    @ResponseStatus(HttpStatus.CREATED)
    // Sets up and registers a brand new consultation visit into the database
    public PatientVisit createConsultationVisit(@RequestBody DoctorConsultationVisitCreateRequestDto requestDto) {
        return patientVisitService.createConsultationVisit(requestDto.getPatientCode(), requestDto.getDoctorCode(), requestDto.getVisitType());
    }

    // Wraps up an ongoing consultation and securely saves the doctor's final diagnosis
    @PutMapping("/{visitId}/consultation")
    public PatientVisit saveConsultation(
            @PathVariable Long visitId,
            @RequestBody DoctorConsultationSaveRequestDto requestDto) {
        return patientVisitService.saveConsultation(visitId, requestDto.getDiagnosis(), requestDto.getStatus());
    }

    // Attaches new observations, remarks, or files to an existing patient visit
    @PostMapping("/{visitId}/notes")
    @ResponseStatus(HttpStatus.CREATED)
    public DoctorVisitNoteDto addVisitNote(
            @PathVariable Long visitId,
            @RequestBody DoctorVisitNoteCreateRequestDto requestDto) {
        DoctorVisitNote note = patientVisitService.addVisitNote(visitId, requestDto.getNoteText(), requestDto.getAttachments());
        DoctorVisitNoteDto noteDto = new DoctorVisitNoteDto();
        noteDto.setId(note.getId());
        noteDto.setNoteText(note.getNoteText());
        noteDto.setCreatedAt(note.getCreatedAt());
        noteDto.setAttachments(new java.util.ArrayList<>());
        return noteDto;
    }

    @PostMapping("/{visitId}/cancel")
    @ResponseStatus(HttpStatus.OK)
    public void cancelVisit(@PathVariable Long visitId) {
        patientVisitService.cancelVisit(visitId);
    }

    // Pulls up the complete breakdown of a specific visit, including all prescriptions, lab tests, and notes
    @GetMapping("/{visitId}/details")
    public DoctorVisitDetailsDto getVisitDetails(@PathVariable Long visitId) {
        return patientVisitService.getVisitDetails(visitId);
    }

    // Retrieves the unified medical history and events timeline for a patient
    @GetMapping("/patient/{patientCode}/timeline")
    public List<com.hms.Backend.doctor.dto.PatientTimelineDto> getPatientTimeline(
            @PathVariable String patientCode) {
        return patientTimelineService.getPatientTimeline(patientCode);
    }

    // Retrieves the enriched detailed timeline with full nested data for each event
    @GetMapping("/patient/{patientCode}/timeline/detailed")
    public List<com.hms.Backend.doctor.dto.PatientVisitDetailedTimelineDto> getDetailedPatientTimeline(
            @PathVariable String patientCode) {
        return patientTimelineService.getDetailedPatientTimeline(patientCode);
    }
}
