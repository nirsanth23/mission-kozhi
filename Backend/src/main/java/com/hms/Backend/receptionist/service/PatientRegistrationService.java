package com.hms.Backend.receptionist.service;

import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;

@Service
public class PatientRegistrationService {

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;

    public PatientRegistration registerPatient(PatientRegistration patient) {
        // Optional logic to check if patient already exists by NIC
        Optional<PatientRegistration> existing = patientRegistrationRepository.findById(patient.getNic());
        if (existing.isPresent()) {
            throw new RuntimeException("Patient with this NIC already exists.");
        }
        return patientRegistrationRepository.save(patient);
    }

    public PatientRegistration getPatientByNic(String nic) {
        return patientRegistrationRepository.findById(nic).orElse(null);
    }
}
