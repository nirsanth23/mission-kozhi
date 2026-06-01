package com.hms.Backend.receptionist.service;

import java.util.Optional;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;

@Service
public class PatientRegistrationService {
    // This service handles all patient registration logic like adding, updating, and ID generation.

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;

    // Get a list of all patients registered in the hospital.
    public List<PatientRegistration> getAllPatients() {
        return patientRegistrationRepository.findAll();
    }

    // Save a new patient. It first checks if the NIC is already there.
    public PatientRegistration registerPatient(PatientRegistration patient) {
        Optional<PatientRegistration> existing = patientRegistrationRepository.findById(patient.getNic());
        if (existing.isPresent()) {
            throw new RuntimeException("Patient with this NIC already exists.");
        }
        return patientRegistrationRepository.save(patient);
    }

    // Create the next Patient ID (like HMS1, HMS2) by looking at the last one in the database.
    public String getNextPatientId() {
        Optional<PatientRegistration> lastPatient = patientRegistrationRepository.findLastPatientByNumericId();
        if (lastPatient.isPresent() && lastPatient.get().getPatientId() != null) {
            String lastId = lastPatient.get().getPatientId();
            if (lastId.startsWith("HMS")) {
                try {
                    int num = Integer.parseInt(lastId.substring(3));
                    return "HMS" + (num + 1);
                } catch (NumberFormatException e) {
                    return "HMS1";
                }
            }
        }
        return "HMS1"; // Starting ID if table is empty
    }

    public PatientRegistration getPatientByNic(String nic) {
        return patientRegistrationRepository.findById(nic).orElse(null);
    }

    public Optional<PatientRegistration> getPatientById(String patientId) {
        return patientRegistrationRepository.findByPatientId(patientId);
    }

    // Update a patient's info (name, email, mobile, etc.) using their NIC.
    public PatientRegistration updatePatient(String nic, PatientRegistration updatedDetails) {
        Optional<PatientRegistration> existingOpt = patientRegistrationRepository.findById(nic);
        if (existingOpt.isPresent()) {
            PatientRegistration existing = existingOpt.get();
            existing.setName(updatedDetails.getName());
            existing.setEmail(updatedDetails.getEmail());
            existing.setMobileNumber(updatedDetails.getMobileNumber());
            existing.setAddress(updatedDetails.getAddress());
            existing.setGender(updatedDetails.getGender());
            existing.setAge(updatedDetails.getAge());
            existing.setEmergencyContact(updatedDetails.getEmergencyContact());
            existing.setEmergencyName(updatedDetails.getEmergencyName());
            existing.setEmergencyRelationship(updatedDetails.getEmergencyRelationship());
            return patientRegistrationRepository.save(existing);
        }
        throw new RuntimeException("Patient not found");
    }

    // Delete a patient from the system.
    public void deletePatient(String nic) {
        patientRegistrationRepository.deleteById(nic);
    }
}
