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

    public String getNextPatientId() {
        Optional<PatientRegistration> lastPatient = patientRegistrationRepository.findTopByPatientIdIsNotNullOrderByPatientIdDesc();
        if (lastPatient.isPresent() && lastPatient.get().getPatientId() != null) {
            String lastId = lastPatient.get().getPatientId();
            if (lastId.startsWith("HMS")) {
                try {
                    int num = Integer.parseInt(lastId.substring(3));
                    return "HMS" + (num + 1);
                } catch (NumberFormatException e) {
                    return "HMS18090";
                }
            }
        }
        return "HMS18090"; // Starting ID if table is empty
    }

    public PatientRegistration getPatientByNic(String nic) {
        return patientRegistrationRepository.findById(nic).orElse(null);
    }

    public Optional<PatientRegistration> getPatientById(String patientId) {
        return patientRegistrationRepository.findByPatientId(patientId);
    }
}
