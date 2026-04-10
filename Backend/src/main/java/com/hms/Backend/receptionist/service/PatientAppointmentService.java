package com.hms.Backend.receptionist.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;

@Service
public class PatientAppointmentService {

    @Autowired
    private PatientAppointmentRepository patientAppointmentRepository;

    public PatientAppointment saveAppointment(PatientAppointment appointment) {
        return patientAppointmentRepository.save(appointment);
    }

    public List<PatientAppointment> getAllAppointments() {
        return patientAppointmentRepository.findAll();
    }

    public PatientAppointment updateArrivedStatus(Long id, boolean arrived) {
        return patientAppointmentRepository.findById(id).map(appointment -> {
            appointment.setArrived(arrived);
            return patientAppointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }
}
