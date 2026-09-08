package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.model.PatientAllergy;
import com.hms.Backend.doctor.repository.PatientAllergyRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.doctor.model.DoctorPatient;
import com.hms.Backend.doctor.repository.DoctorPatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class PatientAllergyService {

    @Autowired
    private PatientAllergyRepository allergyRepository;

    @Autowired
    private PatientRegistrationRepository patientRepository;

    @Autowired
    private DoctorPatientRepository doctorPatientRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    public PatientAllergy addAllergy(String patientId, String allergyDetails) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String doctorId = (auth != null) ? auth.getName().trim() : "UNKNOWN";
        String doctorName = "Unknown Doctor";
        
        Optional<Doctor> doctorOpt = doctorRepository.findByDoctorId(doctorId);
        if (doctorOpt.isPresent()) {
            doctorName = doctorOpt.get().getName();
        }

        String patientName = "Unknown Patient";
        Optional<PatientRegistration> patientOpt = patientRepository.findByPatientId(patientId);
        if (patientOpt.isPresent()) {
            PatientRegistration pr = patientOpt.get();
            patientName = pr.getName();
            pr.setAllergies(allergyDetails);
            patientRepository.save(pr);
        } else {
            throw new RuntimeException("Patient not found with ID: " + patientId);
        }

        // Also update DoctorPatient registry if present
        doctorPatientRepository.findByPatientCode(patientId).ifPresent(dp -> {
            dp.setAllergies(allergyDetails);
            doctorPatientRepository.save(dp);
        });

        PatientAllergy allergy = new PatientAllergy();
        allergy.setAllergyDetails(allergyDetails);
        allergy.setPatientId(patientId);
        allergy.setPatientName(patientName);
        allergy.setDoctorId(doctorId);
        allergy.setDoctorName(doctorName);

        return allergyRepository.save(allergy);
    }
}
