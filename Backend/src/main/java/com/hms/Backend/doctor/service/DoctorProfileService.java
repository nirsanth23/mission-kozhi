package com.hms.Backend.doctor.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hms.Backend.doctor.dto.DoctorProfileDto;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;

@Service
public class DoctorProfileService {

    private static final Long DEFAULT_DOCTOR_ID = 1L;
    private static final String DEFAULT_DOCTOR_CODE = "HMS-DOC-001";

    @Autowired
    private DoctorRepository doctorRepository;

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
     * Get current doctor profile.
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
     * Ensure a default doctor exists for testing/demo purposes
     */
    @Transactional
    public Doctor ensureDefaultDoctorExists() {
        Doctor doctor = resolveCurrentDoctor();

        if (doctor == null) {
            // Create default doctor only when table is empty / no resolvable doctor exists.
            doctor = new Doctor();
            doctor.setDoctorId(DEFAULT_DOCTOR_CODE);
            doctor.setName("Dr. Nirukshith Premkumar");
            doctor.setSpecialization("Neurologist");
            doctor.setEmail("niru.p@hospital.com");
            doctor.setPhone("0771234567");
            doctor.setPhoneCode("+94");
            doctor.setNic("123456789V");
            doctor.setDob("1980-01-01");
            doctor.setLicenseNumber("MC12345");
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
        // Try to find by ID 1
        Doctor doctor = doctorRepository.findById(DEFAULT_DOCTOR_ID).orElse(null);
        if (doctor != null) {
            return doctor;
        }

        // Try to find by default code
        doctor = doctorRepository.findByDoctorId(DEFAULT_DOCTOR_CODE).orElse(null);
        if (doctor != null) {
            return doctor;
        }

        // Fallback to first doctor
        return doctorRepository.findAll().stream().findFirst().orElse(null);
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
