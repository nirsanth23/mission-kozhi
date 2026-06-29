package com.hms.Backend.receptionist.service;

import java.util.Optional;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;

import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import com.hms.Backend.patient_portal.service.PatientPortalService;

@Service
public class PatientRegistrationService {
    // This service handles all patient registration logic like adding, updating, and ID generation.

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;

    // @Lazy breaks the circular dependency: PatientPortalService → PatientRegistrationService → PatientPortalService
    @Autowired
    @Lazy
    private PatientPortalService patientPortalService;

    // Get a list of all patients registered in the hospital.
    public List<PatientRegistration> getAllPatients() {
        return patientRegistrationRepository.findAll();
    }

    // Save a new patient. It first checks if the Patient ID is already there.
    public PatientRegistration registerPatient(PatientRegistration patient) {
        if (patient.getPatientId() == null || patient.getPatientId().isBlank() || "Loading...".equals(patient.getPatientId())) {
            patient.setPatientId(getNextPatientId());
        }
        Optional<PatientRegistration> existing = patientRegistrationRepository.findById(patient.getNic());
        if (existing.isPresent()) {
            throw new RuntimeException("Patient with this NIC already exists.");
        }
        PatientRegistration savedPatient = patientRegistrationRepository.save(patient);

        // Method 2: If the receptionist provided an email, automatically send portal invitation
        if (savedPatient.getEmail() != null && !savedPatient.getEmail().isBlank()) {
            try {
                patientPortalService.createPortalAccountForReceptionistPatient(
                    savedPatient.getPatientId(),
                    savedPatient.getName(),
                    savedPatient.getEmail()
                );
            } catch (Exception e) {
                // Log but don't fail the registration if email sending fails
                org.slf4j.LoggerFactory.getLogger(PatientRegistrationService.class)
                    .warn("Could not create portal account for patient {}: {}", savedPatient.getPatientId(), e.getMessage());
            }
        }
        return savedPatient;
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
            existing.setAllergies(updatedDetails.getAllergies());
            existing.setEmergencyContact(updatedDetails.getEmergencyContact());
            existing.setEmergencyName(updatedDetails.getEmergencyName());
            existing.setEmergencyRelationship(updatedDetails.getEmergencyRelationship());
            existing.setDob(updatedDetails.getDob());
            existing.setInsuranceProvider(updatedDetails.getInsuranceProvider());
            existing.setInsurancePolicyNumber(updatedDetails.getInsurancePolicyNumber());
            return patientRegistrationRepository.save(existing);
        }
        throw new RuntimeException("Patient not found");
    }

    public PatientRegistration updateInsurance(String patientId, String insuranceProvider, String policyNumber, String coverageType) {
        Optional<PatientRegistration> existingOpt = patientRegistrationRepository.findByPatientId(patientId);
        if (existingOpt.isPresent()) {
            PatientRegistration existing = existingOpt.get();
            existing.setInsuranceProvider(insuranceProvider);
            existing.setInsurancePolicyNumber(policyNumber);
            existing.setInsuranceCoverageType(coverageType);
            return patientRegistrationRepository.save(existing);
        }
        throw new RuntimeException("Patient not found with ID: " + patientId);
    }

    // Delete a patient from the system.
    public void deletePatient(String nic) {
        patientRegistrationRepository.deleteById(nic);
    }
}
