package com.hms.Backend.doctor.service;

import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.doctor.dto.DoctorProfileDto;

// Handles the doctor's personal profile information and application settings.
@Service
public class DoctorProfileService {

    private static final String DEFAULT_DOCTOR_CODE = "HMS-DOC-001";

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private com.hms.Backend.admin.repository.ConsultationRoomRepository consultationRoomRepository;

    @Autowired
    private com.hms.Backend.login.repository.UserRepository userRepository;

    @Autowired
    private com.hms.Backend.admin.repository.PasswordPolicyRepository passwordPolicyRepository;

    /**
     * Get doctor profile by ID.
     */
    @Transactional(readOnly = true)
    public DoctorProfileDto getDoctorProfile(Long doctorId) {
        Long safeDoctorId = Objects.requireNonNull(doctorId, "Doctor id must not be null");
        Doctor doctor = doctorRepository.findById(safeDoctorId)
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
        
        // Return mock doctor if no doctor found in database
        if (doctor == null) {
            return createMockDoctorProfile();
        }
        
        return toDoctorProfileDto(doctor);
    }
    
    private DoctorProfileDto createMockDoctorProfile() {
        DoctorProfileDto dto = new DoctorProfileDto();
        dto.setId(1L);
        dto.setDoctorCode("HMS-DOC-001");
        dto.setFullName("Dr. John Doe");
        dto.setSpecialization("General Medicine");
        dto.setPhoneNumber("+1-234-567-8900");
        dto.setEmailAddress("doctor@hospital.com");
        dto.setQualifications("MBBS, MD");
        dto.setBio("Experienced general practitioner with 10+ years of experience");
        dto.setProfilePicture(null);
        dto.setActive(true);
        return dto;
    }

    /**
     * Update doctor's profile information (name, phone, email, etc.)
     */
    @Transactional
    public DoctorProfileDto updateDoctorProfile(Long doctorId, DoctorProfileDto updatePayload) {
        Long safeDoctorId = Objects.requireNonNull(doctorId, "Doctor id must not be null");
        Doctor doctor = doctorRepository.findById(safeDoctorId)
            .orElseThrow(() -> new RuntimeException("Doctor not found with ID: " + doctorId));

        applyProfileUpdates(doctor, updatePayload);

        Doctor updatedDoctor = doctorRepository.save(doctor);
        if (updatedDoctor == null) {
            throw new RuntimeException("Failed to update doctor profile");
        }
        return toDoctorProfileDto(updatedDoctor);
    }

    @Transactional
    // Securely saves any updates or changes made to the current doctor profile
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
        if (authentication != null && authentication.isAuthenticated()
            && authentication.getName() != null
            && !"anonymousUser".equalsIgnoreCase(authentication.getName())) {
            String username = authentication.getName().trim();

            return doctorRepository.findByDoctorId(username)
                .or(() -> doctorRepository.findByEmailIgnoreCase(username))
                .orElse(null);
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
        dto.setMfaEnabled(checkMfaRequired(doctor.getDoctorId(), "DOCTOR"));
        
        // Find assigned consultation room number matching doctor's ID
        if (doctor.getDoctorId() != null) {
            consultationRoomRepository.findByDoctorId(doctor.getDoctorId())
                .ifPresent(room -> dto.setConsultationRoom(room.getRoomNumber()));
        }
        
        return dto;
    }

    private boolean checkMfaRequired(String username, String role) {
        if (username == null) return false;
        com.hms.Backend.login.model.User user = userRepository.findByUsername(username).orElse(null);
        if (user == null) return false;
        
        com.hms.Backend.admin.model.PasswordPolicy policy = passwordPolicyRepository.findAll().stream()
                .filter(com.hms.Backend.admin.model.PasswordPolicy::isActive)
                .findFirst()
                .orElse(null);

        boolean mfaRequired = false;
        if (policy != null && policy.isMfaEnabledGlobally()) {
            boolean roleEnforced = false;
            if (policy.getMfaEnforcedRoles() != null && !policy.getMfaEnforcedRoles().isEmpty()) {
                String[] roles = policy.getMfaEnforcedRoles().split(",");
                for (String r : roles) {
                    if (r.trim().equalsIgnoreCase(role)) {
                        roleEnforced = true;
                        break;
                    }
                }
            }
            if (roleEnforced && !user.isMfaExempt()) {
                mfaRequired = true;
            }
        }
        if (!mfaRequired && user.isMfaEnabled() && !user.isMfaExempt()) {
            mfaRequired = true;
        }
        return mfaRequired;
    }
}
