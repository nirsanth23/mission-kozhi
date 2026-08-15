package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.model.DoctorInpatient;
import com.hms.Backend.doctor.service.DoctorInpatientService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/doctor/inpatients")
@CrossOrigin(origins = "http://localhost:5173")
public class DoctorInpatientController {

    @Autowired
    private DoctorInpatientService service;

    @PostMapping("/admit")
    public ResponseEntity<DoctorInpatient> admitToWard(@RequestBody DoctorInpatient inpatient) {
        DoctorInpatient saved = service.admitPatient(inpatient);
        return ResponseEntity.ok(saved);
    }

    @Autowired
    private com.hms.Backend.doctor.repository.DischargedPatientRepository dischargedPatientRepository;

    @GetMapping("/doctor/{doctorId}")
    public ResponseEntity<java.util.Map<String, Object>> getDoctorRoster(@PathVariable String doctorId) {
        java.util.List<DoctorInpatient> active = service.getActiveInpatientsByDoctor(doctorId);
        java.util.List<com.hms.Backend.doctor.model.DischargedPatient> discharged = dischargedPatientRepository.findByDoctorId(doctorId);
        
        java.util.List<java.util.Map<String, Object>> activeMapped = new java.util.ArrayList<>();
        for (DoctorInpatient p : active) {
            java.util.Map<String, Object> map = new java.util.HashMap<>();
            map.put("id", p.getId());
            map.put("patientId", p.getPatientId());
            map.put("patientName", p.getPatientName());
            map.put("ward", p.getWard());
            map.put("bed", p.getBed());
            map.put("diagnosis", p.getDiagnosis());
            map.put("admissionDate", p.getAdmissionDate());
            map.put("doctorId", p.getDoctorId());
            map.put("doctorName", p.getDoctorName());
            map.put("status", p.getStatus());
            map.put("lastConsultationTime", service.getLastConsultationTime(p.getPatientId()));
            map.put("lastConsultationDesc", service.getLastConsultationDesc(p.getPatientId()));
            activeMapped.add(map);
        }

        java.util.List<java.util.Map<String, Object>> dischargedMapped = new java.util.ArrayList<>();
        for (com.hms.Backend.doctor.model.DischargedPatient p : discharged) {
            java.util.Map<String, Object> map = new java.util.HashMap<>();
            map.put("id", p.getId());
            map.put("patientId", p.getPatientId());
            map.put("patientName", p.getPatientName());
            map.put("ward", p.getWard());
            map.put("bed", p.getBed());
            map.put("diagnosis", p.getDiagnosis());
            map.put("admissionDate", p.getAdmissionDate());
            map.put("dischargeDate", p.getDischargeDate());
            map.put("doctorId", p.getDoctorId());
            map.put("doctorName", p.getDoctorName());
            map.put("lastConsultationTime", service.getLastConsultationTime(p.getPatientId()));
            map.put("lastConsultationDesc", service.getLastConsultationDesc(p.getPatientId()));
            dischargedMapped.add(map);
        }

        java.util.Map<String, Object> response = new java.util.HashMap<>();
        response.put("active", activeMapped);
        response.put("discharged", dischargedMapped);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{patientId}/discharge")
    public ResponseEntity<DoctorInpatient> dischargePatient(
            @PathVariable String patientId,
            @RequestParam(required = false) Long visitId) {
        try {
            DoctorInpatient discharged = service.dischargePatient(patientId, visitId);
            return ResponseEntity.ok(discharged);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
}
