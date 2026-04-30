package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.dto.DoctorConsultationSaveRequestDto;
import com.hms.Backend.doctor.dto.DoctorConsultationVisitCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorVisitDetailsDto;
import com.hms.Backend.doctor.dto.DoctorVisitNoteCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorVisitNoteDto;
import com.hms.Backend.doctor.model.DoctorVisitNote;
import com.hms.Backend.doctor.model.PatientVisit;
import com.hms.Backend.doctor.service.PatientVisitService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/doctor/patient-visits")
@RequiredArgsConstructor
public class PatientVisitController {

    private final PatientVisitService patientVisitService;

    @GetMapping("/patient/{patientCode}")
    public List<PatientVisit> getPatientVisits(@PathVariable String patientCode) {
        return patientVisitService.getPatientVisits(patientCode);
    }

    @GetMapping("/doctor/{doctorCode}")
    public List<PatientVisit> getDoctorVisits(@PathVariable String doctorCode) {
        return patientVisitService.getDoctorVisits(doctorCode);
    }

    @GetMapping("/patient/{patientCode}/doctor/{doctorCode}")
    public List<PatientVisit> getPatientDoctorVisits(
            @PathVariable String patientCode,
            @PathVariable String doctorCode) {
        return patientVisitService.getPatientDoctorVisits(patientCode, doctorCode);
    }

    @PostMapping("/consultation")
    @ResponseStatus(HttpStatus.CREATED)
    public PatientVisit createConsultationVisit(@RequestBody DoctorConsultationVisitCreateRequestDto requestDto) {
        return patientVisitService.createConsultationVisit(requestDto.getPatientCode(), requestDto.getDoctorCode(), requestDto.getVisitType());
    }

    @PutMapping("/{visitId}/consultation")
    public PatientVisit saveConsultation(
            @PathVariable Long visitId,
            @RequestBody DoctorConsultationSaveRequestDto requestDto) {
        return patientVisitService.saveConsultation(visitId, requestDto.getDiagnosis(), requestDto.getStatus());
    }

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

    @GetMapping("/{visitId}/details")
    public DoctorVisitDetailsDto getVisitDetails(@PathVariable Long visitId) {
        return patientVisitService.getVisitDetails(visitId);
    }
}
