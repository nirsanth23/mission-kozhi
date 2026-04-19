package com.hms.Backend.receptionist.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.hms.Backend.appointments.model.Appointment;
import com.hms.Backend.appointments.service.AppointmentService;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.service.PatientRegistrationService;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;

@RestController
@RequestMapping("/api/appointments")
public class PatientAppointmentController {

    @Autowired
    private AppointmentService appointmentService;

    @Autowired
    private PatientRegistrationService patientService;

    @Autowired
    private DoctorRepository doctorRepository;

    @PostMapping("/create")
    public ResponseEntity<Appointment> createAppointment(@RequestBody Appointment appointment) {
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

        Appointment saved = appointmentService.saveAppointment(appointment);
        return new ResponseEntity<>(saved, HttpStatus.CREATED);
    }

    @GetMapping("/all")
    public ResponseEntity<List<Appointment>> getAllAppointments() {
        List<Appointment> appointments = appointmentService.getAllAppointments();
        return new ResponseEntity<>(appointments, HttpStatus.OK);
    }

    @PatchMapping("/{id}/arrived")
    public ResponseEntity<Appointment> updateArrivedStatus(@PathVariable Long id, @RequestBody Boolean arrived) {
        Appointment updated = appointmentService.updateArrivedStatus(id, arrived);
        return new ResponseEntity<>(updated, HttpStatus.OK);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAppointment(@PathVariable Long id) {
        appointmentService.deleteAppointment(id);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Appointment> updateAppointment(@PathVariable Long id, @RequestBody Appointment appointment) {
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

        Appointment updated = appointmentService.saveAppointment(appointment);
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
