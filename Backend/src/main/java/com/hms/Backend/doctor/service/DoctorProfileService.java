package com.hms.Backend.doctor.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hms.Backend.doctor.dto.DoctorProfileDto;
import com.hms.Backend.doctor.model.Doctor;
import com.hms.Backend.doctor.repository.DoctorProfileRepository;

@Service
public class DoctorProfileService {

    private static final Long DEFAULT_DOCTOR_ID = 1L;
    private static final String DEFAULT_DOCTOR_CODE = "D-4492";

    @Autowired
    private DoctorProfileRepository doctorRepository;

    /**
     * Get doctor profile by ID. For demo/testing, using hardcoded ID 1.
     * In a real system, this would get the logged-in user's ID from authentication context.
     */
    @Transactional(readOnly = true)
    public DoctorProfileDto getDoctorProfile(Long doctorId) {
        Doctor doctor = doctorRepository.findById(doctorId)
            .orElse(null);
        
        if (doctor == null) {
            return null;
        }
        
        return toDoctorProfileDto(doctor);
    }

    /**
     * Get current doctor profile. Uses default doctor ID = 1.
     * In a real system, this would use authentication context to get the logged-in doctor's ID.
     */
    @Transactional
    public DoctorProfileDto getCurrentDoctorProfile() {
        Doctor doctor = resolveCurrentDoctor();
        if (doctor == null) {
            doctor = ensureDefaultDoctorExists();
        }
        
        // Ensure wardNumber is set
        if (doctor != null && doctor.getWardNumber() == null) {
            // Update wardNumber if null
            doctor.setWardNumber("ICU");
            doctor = doctorRepository.save(doctor);
        }
        
        return doctor != null ? toDoctorProfileDto(doctor) : null;
    }

    /**
     * Update doctor's profile information (name, phone, email, etc.)
     * The doctorCode cannot be changed as it's the unique identifier created by admin.
     */
    @Transactional
    public DoctorProfileDto updateDoctorProfile(Long doctorId, DoctorProfileDto updatePayload) {
        Doctor doctor = doctorRepository.findById(doctorId)
            .orElseThrow(() -> new RuntimeException("Doctor not found with ID: " + doctorId));

        applyProfileUpdates(doctor, updatePayload);

        Doctor updatedDoctor = doctorRepository.save(doctor);
        return toDoctorProfileDto(updatedDoctor);
    }

    @Transactional
    public DoctorProfileDto updateCurrentDoctorProfile(DoctorProfileDto updatePayload) {
        Doctor doctor = resolveCurrentDoctor();
        if (doctor == null) {
            doctor = ensureDefaultDoctorExists();
        }

        applyProfileUpdates(doctor, updatePayload);

        Doctor updatedDoctor = doctorRepository.save(doctor);
        return toDoctorProfileDto(updatedDoctor);
    }

    private void applyProfileUpdates(Doctor doctor, DoctorProfileDto updatePayload) {

        // Only allow updating certain fields
        if (updatePayload.getFullName() != null && !updatePayload.getFullName().trim().isEmpty()) {
            doctor.setFullName(updatePayload.getFullName());
        }
        if (updatePayload.getPhoneNumber() != null) {
            doctor.setPhoneNumber(updatePayload.getPhoneNumber());
        }
        if (updatePayload.getEmailAddress() != null) {
            doctor.setEmailAddress(updatePayload.getEmailAddress());
        }
        if (updatePayload.getSpecialization() != null) {
            doctor.setSpecialization(updatePayload.getSpecialization());
        }
        if (updatePayload.getQualifications() != null) {
            doctor.setQualifications(updatePayload.getQualifications());
        }
        if (updatePayload.getBio() != null) {
            doctor.setBio(updatePayload.getBio());
        }
        if (updatePayload.getProfilePicture() != null) {
            doctor.setProfilePicture(updatePayload.getProfilePicture());
        }

        if (doctor.getWardNumber() == null || doctor.getWardNumber().trim().isEmpty()) {
            doctor.setWardNumber("ICU");
        }
    }

    /**
     * Ensure a default doctor exists for testing/demo purposes
     */
    @Transactional
    public Doctor ensureDefaultDoctorExists() {
        Doctor doctor = resolveCurrentDoctor();

        if (doctor == null) {
            // Create default doctor only when table is empty / no resolvable doctor exists.
            doctor = new Doctor(DEFAULT_DOCTOR_CODE, "Dr. Nirukshith Premkumar");
            doctor.setSpecialization("Neurologist");
            doctor.setEmailAddress("niru.p@hospital.com");
            doctor.setPhoneNumber("+94 77 123 4567");
            doctor.setQualifications("MD, DNB");
            doctor.setWardNumber("ICU");
            doctor = doctorRepository.save(doctor);
        } else if (doctor.getWardNumber() == null || doctor.getWardNumber().trim().isEmpty()) {
            doctor.setWardNumber("ICU");
            doctor = doctorRepository.save(doctor);
        }

        return doctor;
    }

    private Doctor resolveCurrentDoctor() {
        Doctor doctor = doctorRepository.findById(DEFAULT_DOCTOR_ID).orElse(null);
        if (doctor != null) {
            return doctor;
        }

        doctor = doctorRepository.findByDoctorCode(DEFAULT_DOCTOR_CODE).orElse(null);
        if (doctor != null) {
            return doctor;
        }

        return doctorRepository.findFirstByOrderByIdAsc().orElse(null);
    }

    private DoctorProfileDto toDoctorProfileDto(Doctor doctor) {
        DoctorProfileDto dto = new DoctorProfileDto();
        dto.setId(doctor.getId());
        dto.setDoctorCode(doctor.getDoctorCode());
        dto.setFullName(doctor.getFullName());
        dto.setSpecialization(doctor.getSpecialization());
        dto.setPhoneNumber(doctor.getPhoneNumber());
        dto.setEmailAddress(doctor.getEmailAddress());
        dto.setQualifications(doctor.getQualifications());
        dto.setBio(doctor.getBio());
        dto.setProfilePicture(doctor.getProfilePicture());
        dto.setActive(doctor.getActive());
        dto.setWardNumber(doctor.getWardNumber());
        return dto;
    }
}
