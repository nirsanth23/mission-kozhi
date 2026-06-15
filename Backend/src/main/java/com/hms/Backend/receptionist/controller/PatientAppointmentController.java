package com.hms.Backend.receptionist.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.service.PatientAppointmentService;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.service.PatientRegistrationService;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;

@RestController
@RequestMapping("/api/appointments")
public class PatientAppointmentController {
    // This controller provides API endpoints for the Receptionist to book and manage appointments.

    @Autowired
    private PatientAppointmentService appointmentService;

    @Autowired
    private PatientRegistrationService patientService;

    @Autowired
    private DoctorRepository doctorRepository;

    @PostMapping("/create")
    public ResponseEntity<PatientAppointment> createAppointment(@RequestBody PatientAppointment appointment) {
        // Resolve Patient
        if (appointment.getPatient() != null && appointment.getPatient().getNic() != null) {
            PatientRegistration patient = patientService.getPatientByNic(appointment.getPatient().getNic());
            appointment.setPatient(patient);
        }

        // Resolve Doctor
        if (appointment.getDoctor() != null && appointment.getDoctor().getId() != null) {
            Doctor doctor = doctorRepository.findById(appointment.getDoctor().getId()).orElse(null);
            appointment.setDoctor(doctor);
        }

        PatientAppointment saved = appointmentService.saveAppointment(appointment);
        return new ResponseEntity<>(saved, HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    public ResponseEntity<PatientAppointment> getAppointmentById(@PathVariable Long id) {
        return appointmentService.getAppointmentById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/all")
    public ResponseEntity<List<PatientAppointment>> getAllAppointments() {
        List<PatientAppointment> appointments = appointmentService.getAllAppointments();
        return new ResponseEntity<>(appointments, HttpStatus.OK);
    }

    @PatchMapping("/{id}/arrived")
    public ResponseEntity<PatientAppointment> updateArrivedStatus(@PathVariable Long id, @RequestBody Boolean arrived) {
        PatientAppointment updated = appointmentService.updateArrivedStatus(id, arrived);
        return new ResponseEntity<>(updated, HttpStatus.OK);
    }

    // Mark full check-in: sets arrived=true and status="Checked In"
    @PatchMapping("/{id}/checkin")
    public ResponseEntity<PatientAppointment> checkInPatient(@PathVariable Long id) {
        PatientAppointment updated = appointmentService.checkInPatient(id);
        return new ResponseEntity<>(updated, HttpStatus.OK);
    }

    // Get today's appointments filtered server-side
    @GetMapping("/today")
    public ResponseEntity<List<PatientAppointment>> getTodayAppointments() {
        String today = java.time.LocalDate.now().toString();
        List<PatientAppointment> all = appointmentService.getAllAppointments();
        List<PatientAppointment> todayList = all.stream()
            .filter(a -> today.equals(a.getAppointmentDate()))
            .sorted(java.util.Comparator.comparing(a -> a.getAppointmentTime() != null ? a.getAppointmentTime() : ""))
            .collect(java.util.stream.Collectors.toList());
        return ResponseEntity.ok(todayList);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAppointment(@PathVariable Long id) {
        appointmentService.deleteAppointment(id);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    @PutMapping("/{id}")
    public ResponseEntity<PatientAppointment> updateAppointment(@PathVariable Long id, @RequestBody PatientAppointment appointment) {
        appointment.setId(id);
        
        // Resolve Patient
        if (appointment.getPatient() != null && appointment.getPatient().getNic() != null) {
            PatientRegistration patient = patientService.getPatientByNic(appointment.getPatient().getNic());
            appointment.setPatient(patient);
        }

        // Resolve Doctor
        if (appointment.getDoctor() != null && appointment.getDoctor().getId() != null) {
            Doctor doctor = doctorRepository.findById(appointment.getDoctor().getId()).orElse(null);
            appointment.setDoctor(doctor);
        }

        PatientAppointment updated = appointmentService.saveAppointment(appointment);
        return new ResponseEntity<>(updated, HttpStatus.OK);
    }

    @GetMapping("/next-no")
    public ResponseEntity<Integer> getNextNo(
            @RequestParam Long doctorId,
            @RequestParam String date,
            @RequestParam String time) {
        return ResponseEntity.ok(appointmentService.getNextAppointmentNo(doctorId, date, time));
    }

    @GetMapping("/remaining-slots")
    public ResponseEntity<Integer> getRemainingSlots(
            @RequestParam Long doctorId,
            @RequestParam String doctorName,
            @RequestParam String date,
            @RequestParam String time) {
        return ResponseEntity.ok(appointmentService.getRemainingSlots(doctorId, doctorName, date, time));
    }
}
