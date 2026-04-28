package com.hms.Backend.receptionist.service;

import java.util.Optional;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;

@Service
public class PatientRegistrationService {

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;

    public List<PatientRegistration> getAllPatients() {
        return patientRegistrationRepository.findAll();
    }

    public PatientRegistration registerPatient(PatientRegistration patient) {
        // Optional logic to check if patient already exists by NIC
        Optional<PatientRegistration> existing = patientRegistrationRepository.findById(patient.getNic());
        if (existing.isPresent()) {
            throw new RuntimeException("Patient with this NIC already exists.");
        }
        return patientRegistrationRepository.save(patient);
    }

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

    public void deletePatient(String nic) {
        patientRegistrationRepository.deleteById(nic);
    }
}
