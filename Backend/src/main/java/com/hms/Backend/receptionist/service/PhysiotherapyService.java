package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.PhysiotherapyAppointment;
import com.hms.Backend.receptionist.repository.PhysiotherapyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class PhysiotherapyService {

    @Autowired
    private PhysiotherapyRepository physiotherapyRepository;

    public PhysiotherapyAppointment createAppointment(PhysiotherapyAppointment appointment) {
        if (appointment == null) {
            throw new IllegalArgumentException("Appointment cannot be null");
        }
        return physiotherapyRepository.save(appointment);
    }

    public List<PhysiotherapyAppointment> getAllAppointments() {
        return physiotherapyRepository.findAll();
    }

    public Optional<PhysiotherapyAppointment> getAppointmentById(Long id) {
        if (id == null) {
            return Optional.empty();
        }
        return physiotherapyRepository.findById(id);
    }

    public PhysiotherapyAppointment updateAppointment(Long id, PhysiotherapyAppointment appointmentDetails) {
        if (id == null || appointmentDetails == null) {
            throw new IllegalArgumentException("ID and appointment details cannot be null");
        }
        PhysiotherapyAppointment appointment = physiotherapyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Appointment not found with id: " + id));

        appointment.setPatientName(appointmentDetails.getPatientName());
        appointment.setTherapistName(appointmentDetails.getTherapistName());
        appointment.setAppointmentDate(appointmentDetails.getAppointmentDate());
        appointment.setAppointmentTime(appointmentDetails.getAppointmentTime());
        appointment.setStatus(appointmentDetails.getStatus());

        return physiotherapyRepository.save(appointment);
    }

    public void deleteAppointment(Long id) {
        if (id != null) {
            physiotherapyRepository.deleteById(id);
        }
    }
}
