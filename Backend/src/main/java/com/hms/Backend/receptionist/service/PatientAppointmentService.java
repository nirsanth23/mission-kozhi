package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class PatientAppointmentService {

    @Autowired
    private PatientAppointmentRepository appointmentRepository;

    public PatientAppointment saveAppointment(PatientAppointment appointment) {
        if (appointment.getDoctorName() != null && appointment.getAppointmentDate() != null && appointment.getAppointmentTime() != null) {
            int remaining = getRemainingSlots(appointment.getDoctorName(), appointment.getAppointmentDate(), appointment.getAppointmentTime());
            if (remaining <= 0) {
                throw new RuntimeException("No slots available for this time!");
            }
        }
        
        return appointmentRepository.save(appointment);
    }

    public Optional<PatientAppointment> getAppointmentById(Long id) {
        return appointmentRepository.findById(id);
    }

    public List<PatientAppointment> getAllAppointments() {
        return appointmentRepository.findAll();
    }

    public List<PatientAppointment> getAppointmentsByDoctorName(String doctorName) {
        return appointmentRepository.findByDoctorName(doctorName);
    }

    public PatientAppointment updateArrivedStatus(Long id, Boolean arrived) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setStatus("Checked In");
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }

    public PatientAppointment checkInPatient(Long id) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setStatus("Checked In");
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }
    
    public PatientAppointment updateStatus(Long id, String status) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setStatus(status);
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }

    public PatientAppointment updateDiagnosis(Long id, String diagnosis) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setNotes(diagnosis);
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }

    @org.springframework.transaction.annotation.Transactional
    public void deleteAppointment(Long id) {
        appointmentRepository.deleteById(id);
    }

    public Integer getNextAppointmentNo(String doctorName, String date, String time) {
        long count = appointmentRepository.countByDoctorNameAndAppointmentDateAndAppointmentTime(doctorName, date, time);
        return (int) (count + 1);
    }

    public Integer getRemainingSlots(String doctorName, String date, String time) {
        List<PatientAppointment> apps = appointmentRepository.findByDoctorNameAndAppointmentDate(doctorName, date);
        long current = apps.stream()
                .filter(a -> a.getAppointmentTime() != null && a.getAppointmentTime().equals(time))
                .count();
        return (int) Math.max(0, 10 - current);
    }
}
