package com.hms.Backend.doctor.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.Authentication;
import com.hms.Backend.doctor.dto.DoctorProfileDto;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;

@Service
public class DoctorProfileService {

    private static final String DEFAULT_DOCTOR_CODE = "HMS-DOC-001";

    @Autowired
    private DoctorRepository doctorRepository;

    /**
     * Get doctor profile by ID.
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
     * Get current doctor profile based on authenticated user.
     */
    @Transactional
    public DoctorProfileDto getCurrentDoctorProfile() {
        Doctor doctor = resolveCurrentDoctor();
        
        // Ensure wardNumber is set for consistency in dashboard
        if (doctor != null && (doctor.getWardNumber() == null || doctor.getWardNumber().trim().isEmpty())) {
            doctor.setWardNumber("ICU");
            doctor = doctorRepository.save(doctor);
        }
        
        return doctor != null ? toDoctorProfileDto(doctor) : null;
    }

    /**
     * Update doctor's profile information (name, phone, email, etc.)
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
            throw new RuntimeException("No authenticated doctor found to update.");
        }

        applyProfileUpdates(doctor, updatePayload);

        Doctor updatedDoctor = doctorRepository.save(doctor);
        return toDoctorProfileDto(updatedDoctor);
    }

    private void applyProfileUpdates(Doctor doctor, DoctorProfileDto updatePayload) {

        // Only allow updating certain fields
        if (updatePayload.getFullName() != null && !updatePayload.getFullName().trim().isEmpty()) {
            doctor.setName(updatePayload.getFullName());
        }
        if (updatePayload.getPhoneNumber() != null) {
            doctor.setPhone(updatePayload.getPhoneNumber());
        }
        if (updatePayload.getEmailAddress() != null) {
            doctor.setEmail(updatePayload.getEmailAddress());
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
            doctor.setProfilePic(updatePayload.getProfilePicture());
        }

        if (doctor.getWardNumber() == null || doctor.getWardNumber().trim().isEmpty()) {
            doctor.setWardNumber("ICU");
        }
    }

    /**
     * Resolve the current doctor from the authentication context.
     * The username in HMS matches the doctorId (e.g., HMS-DOC-001).
     */
    private Doctor resolveCurrentDoctor() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()) {
            String username = authentication.getName();
            return doctorRepository.findByDoctorId(username).orElse(null);
        }
        return null;
    }

    private DoctorProfileDto toDoctorProfileDto(Doctor doctor) {
        DoctorProfileDto dto = new DoctorProfileDto();
        dto.setId(doctor.getId());
        dto.setDoctorCode(doctor.getDoctorId());
        dto.setFullName(doctor.getName());
        dto.setSpecialization(doctor.getSpecialization());
        dto.setPhoneNumber(doctor.getPhone());
        dto.setEmailAddress(doctor.getEmail());
        dto.setQualifications(doctor.getQualifications());
        dto.setBio(doctor.getBio());
        dto.setProfilePicture(doctor.getProfilePic());
        dto.setActive(true); // Default to active for admin model
        dto.setWardNumber(doctor.getWardNumber());
        return dto;
    }
}
