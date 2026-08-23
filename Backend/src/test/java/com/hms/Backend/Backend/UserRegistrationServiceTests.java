package com.hms.Backend.Backend;

import com.hms.Backend.admin.dto.UserProfileUpdateRequest;
import com.hms.Backend.admin.dto.UserRegistrationRequest;
import com.hms.Backend.admin.model.*;
import com.hms.Backend.admin.repository.*;
import com.hms.Backend.admin.service.UserRegistrationService;
import com.hms.Backend.admin.service.UserValidationService;
import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for UserRegistrationService.
 *
 * Covers:
 *  - registerUser() for all 5 roles (Doctor, Nurse, Pharmacist, Lab Technician, Receptionist)
 *  - ID generation logic (generateNextId)
 *  - Global login account creation (createGlobalUserAccount)
 *  - Welcome email firing (sendWelcomeEmailAsync)
 *  - getUserProfile() for all roles
 *  - updateUserProfile() for all roles including User table sync
 *  - Duplicate validation delegation (via UserValidationService)
 *  - Invalid role handling
 */
@ExtendWith(MockitoExtension.class)
@org.mockito.junit.jupiter.MockitoSettings(strictness = org.mockito.quality.Strictness.LENIENT)
class UserRegistrationServiceTests {

    @InjectMocks
    private UserRegistrationService service;

    @Mock private DoctorRepository doctorRepository;
    @Mock private NurseRepository nurseRepository;
    @Mock private PharmacistRepository pharmacistRepository;
    @Mock private LabTechnicianRepository labTechnicianRepository;
    @Mock private ReceptionistRepository receptionistRepository;
    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JavaMailSender mailSender;
    @Mock private UserValidationService validationService;

    // ─────────────────────────────────────────────────────────────────────────
    // Helper: build a base UserRegistrationRequest with common fields
    // ─────────────────────────────────────────────────────────────────────────
    private UserRegistrationRequest buildRequest(String role) {
        UserRegistrationRequest req = new UserRegistrationRequest();
        req.setRole(role);
        req.setName("Test User");
        req.setNic("200012345678V");
        req.setDob("1990-01-01");
        req.setPhoneCode("+94");
        req.setPhone("0771234567");
        req.setEmail("test@hms.com");
        return req;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // registerUser() — Doctor
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testRegisterDoctor_GeneratesIdAndSavesCredentials() {
        UserRegistrationRequest req = buildRequest("Doctor");
        req.setSpecialization("Cardiology");
        req.setLicenseNumber("LIC-001");

        // No existing doctors → first ID
        when(doctorRepository.findAllDoctorIds()).thenReturn(java.util.Collections.emptyList()); when(userRepository.findByUsername(anyString())).thenReturn(java.util.Optional.empty());
        when(doctorRepository.save(any(Doctor.class))).thenAnswer(inv -> inv.getArgument(0));
        when(passwordEncoder.encode(anyString())).thenReturn("ENCODED_PWD");
        doNothing().when(validationService).validateEmailNotTaken(anyString());
        doNothing().when(validationService).validateNicNotTaken(anyString());
        doNothing().when(validationService).validatePhoneNotTaken(anyString());
        doNothing().when(mailSender).send(any(SimpleMailMessage.class));

        Map<String, Object> result = service.registerUser(req);

        assertEquals("HMS-DOC-001", result.get("generatedId"));
        assertTrue(result.get("message").toString().contains("Doctor"));
        verify(doctorRepository, times(1)).save(any(Doctor.class));
        verify(userRepository, times(1)).save(any(User.class));
    }

    @Test
    void testRegisterDoctor_IncrementsExistingId() {
        UserRegistrationRequest req = buildRequest("Doctor");
        req.setSpecialization("Neurology");

        when(doctorRepository.findAllDoctorIds()).thenReturn(java.util.List.of("HMS-DOC-012")); when(userRepository.findByUsername(anyString())).thenReturn(java.util.Optional.empty());
        when(doctorRepository.save(any(Doctor.class))).thenAnswer(inv -> inv.getArgument(0));
        when(passwordEncoder.encode(anyString())).thenReturn("ENCODED");
        doNothing().when(validationService).validateEmailNotTaken(anyString());
        doNothing().when(validationService).validateNicNotTaken(anyString());
        doNothing().when(validationService).validatePhoneNotTaken(anyString());
        doNothing().when(mailSender).send(any(SimpleMailMessage.class));

        Map<String, Object> result = service.registerUser(req);

        assertEquals("HMS-DOC-013", result.get("generatedId"));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // registerUser() — Nurse
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testRegisterNurse_GeneratesIdAndSavesCredentials() {
        UserRegistrationRequest req = buildRequest("Nurse");
        req.setNurseCategory("Head Nurse");
        req.setDepartmentType("ICU");
        req.setDepartmentId(2L);
        req.setDepartmentName("Intensive Care");

        when(nurseRepository.findAllNurseIds()).thenReturn(java.util.List.of("HMS-NUR-005")); when(userRepository.findByUsername(anyString())).thenReturn(java.util.Optional.empty());
        when(nurseRepository.save(any(Nurse.class))).thenAnswer(inv -> inv.getArgument(0));
        when(passwordEncoder.encode(anyString())).thenReturn("ENCODED");
        doNothing().when(validationService).validateEmailNotTaken(anyString());
        doNothing().when(validationService).validateNicNotTaken(anyString());
        doNothing().when(validationService).validatePhoneNotTaken(anyString());
        doNothing().when(mailSender).send(any(SimpleMailMessage.class));

        Map<String, Object> result = service.registerUser(req);

        assertEquals("HMS-NUR-006", result.get("generatedId"));
        verify(nurseRepository, times(1)).save(any(Nurse.class));
        verify(userRepository, times(1)).save(any(User.class));
    }

    @Test
    void testRegisterNurse_FallsBackToNurseTypeWhenCategoryNull() {
        UserRegistrationRequest req = buildRequest("Nurse");
        req.setNurseType("Normal Nurse"); // nurseCategory is null
        req.setNurseCategory(null);

        when(nurseRepository.findAllNurseIds()).thenReturn(java.util.Collections.emptyList()); when(userRepository.findByUsername(anyString())).thenReturn(java.util.Optional.empty());
        when(nurseRepository.save(any(Nurse.class))).thenAnswer(inv -> {
            Nurse n = inv.getArgument(0);
            // category should fall back to nurseType value
            assertEquals("Normal Nurse", n.getNurseType());
            return n;
        });
        when(passwordEncoder.encode(anyString())).thenReturn("ENC");
        doNothing().when(validationService).validateEmailNotTaken(anyString());
        doNothing().when(validationService).validateNicNotTaken(anyString());
        doNothing().when(validationService).validatePhoneNotTaken(anyString());
        doNothing().when(mailSender).send(any(SimpleMailMessage.class));

        Map<String, Object> result = service.registerUser(req);
        assertEquals("HMS-NUR-001", result.get("generatedId"));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // registerUser() — Pharmacist
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testRegisterPharmacist_GeneratesIdAndSavesCredentials() {
        UserRegistrationRequest req = buildRequest("Pharmacist");
        req.setLicenseNumber("PHARM-LIC-999");

        when(pharmacistRepository.findAllPharmacistIds()).thenReturn(java.util.List.of("HMS-PHR-002")); when(userRepository.findByUsername(anyString())).thenReturn(java.util.Optional.empty());
        when(pharmacistRepository.save(any(Pharmacist.class))).thenAnswer(inv -> inv.getArgument(0));
        when(passwordEncoder.encode(anyString())).thenReturn("ENCODED");
        doNothing().when(validationService).validateEmailNotTaken(anyString());
        doNothing().when(validationService).validateNicNotTaken(anyString());
        doNothing().when(validationService).validatePhoneNotTaken(anyString());
        doNothing().when(mailSender).send(any(SimpleMailMessage.class));

        Map<String, Object> result = service.registerUser(req);

        assertEquals("HMS-PHR-003", result.get("generatedId"));
        verify(pharmacistRepository, times(1)).save(any(Pharmacist.class));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // registerUser() — Lab Technician
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testRegisterLabTechnician_GeneratesIdAndSavesCredentials() {
        UserRegistrationRequest req = buildRequest("Lab Technician");
        req.setLab("Pathology Lab");

        when(labTechnicianRepository.findLastLabTechId()).thenReturn(null);
        when(labTechnicianRepository.save(any(LabTechnician.class))).thenAnswer(inv -> inv.getArgument(0));
        when(passwordEncoder.encode(anyString())).thenReturn("ENCODED");
        doNothing().when(validationService).validateEmailNotTaken(anyString());
        doNothing().when(validationService).validateNicNotTaken(anyString());
        doNothing().when(validationService).validatePhoneNotTaken(anyString());
        doNothing().when(mailSender).send(any(SimpleMailMessage.class));

        Map<String, Object> result = service.registerUser(req);

        assertEquals("HMS-LAB-001", result.get("generatedId"));
        verify(labTechnicianRepository, times(1)).save(any(LabTechnician.class));
        verify(userRepository, times(1)).save(any(User.class));
    }

    @Test
    void testRegisterLabTechnician_RoleStoredAsLAB_TECHNICIAN() {
        UserRegistrationRequest req = buildRequest("Lab Technician");

        when(labTechnicianRepository.findLastLabTechId()).thenReturn("HMS-LAB-001");
        when(labTechnicianRepository.save(any(LabTechnician.class))).thenAnswer(inv -> inv.getArgument(0));
        when(passwordEncoder.encode(anyString())).thenReturn("ENC");
        doNothing().when(validationService).validateEmailNotTaken(anyString());
        doNothing().when(validationService).validateNicNotTaken(anyString());
        doNothing().when(validationService).validatePhoneNotTaken(anyString());
        doNothing().when(mailSender).send(any(SimpleMailMessage.class));

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        service.registerUser(req);

        verify(userRepository).save(userCaptor.capture());
        // "Lab Technician" → "LAB_TECHNICIAN"
        assertEquals("LAB_TECHNICIAN", userCaptor.getValue().getRole());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // registerUser() — Receptionist
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testRegisterReceptionist_GeneratesIdAndSavesCredentials() {
        UserRegistrationRequest req = buildRequest("Receptionist");

        when(receptionistRepository.findAllReceptionistIds()).thenReturn(java.util.List.of("HMS-REC-009")); when(userRepository.findByUsername(anyString())).thenReturn(java.util.Optional.empty());
        when(receptionistRepository.save(any(Receptionist.class))).thenAnswer(inv -> inv.getArgument(0));
        when(passwordEncoder.encode(anyString())).thenReturn("ENCODED");
        doNothing().when(validationService).validateEmailNotTaken(anyString());
        doNothing().when(validationService).validateNicNotTaken(anyString());
        doNothing().when(validationService).validatePhoneNotTaken(anyString());
        doNothing().when(mailSender).send(any(SimpleMailMessage.class));

        Map<String, Object> result = service.registerUser(req);

        assertEquals("HMS-REC-010", result.get("generatedId"));
        verify(receptionistRepository, times(1)).save(any(Receptionist.class));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // registerUser() — Invalid role
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testRegisterUser_InvalidRoleThrowsIllegalArgument() {
        UserRegistrationRequest req = buildRequest("Janitor");

        doNothing().when(validationService).validateEmailNotTaken(anyString());
        doNothing().when(validationService).validateNicNotTaken(anyString());
        doNothing().when(validationService).validatePhoneNotTaken(anyString());

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.registerUser(req));
        assertTrue(ex.getMessage().contains("Invalid user role: Janitor"));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Credential creation — password is encoded and user is enabled
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testRegisterUser_CredentialIsEncodedAndUserEnabled() {
        UserRegistrationRequest req = buildRequest("Doctor");
        req.setSpecialization("General");

        when(doctorRepository.findAllDoctorIds()).thenReturn(java.util.Collections.emptyList()); when(userRepository.findByUsername(anyString())).thenReturn(java.util.Optional.empty());
        when(doctorRepository.save(any(Doctor.class))).thenAnswer(inv -> inv.getArgument(0));
        when(passwordEncoder.encode(anyString())).thenReturn("BCrypt$ENCODED");
        doNothing().when(validationService).validateEmailNotTaken(anyString());
        doNothing().when(validationService).validateNicNotTaken(anyString());
        doNothing().when(validationService).validatePhoneNotTaken(anyString());
        doNothing().when(mailSender).send(any(SimpleMailMessage.class));

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        service.registerUser(req);

        verify(userRepository).save(userCaptor.capture());
        User saved = userCaptor.getValue();
        assertEquals("BCrypt$ENCODED", saved.getPassword());
        assertTrue(saved.isEnabled());
        assertEquals("DOCTOR", saved.getRole());
        assertEquals("HMS-DOC-001", saved.getUsername());
        assertEquals("Test User", saved.getFullName());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Validation delegation — duplicate email / NIC / phone
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testRegisterUser_DuplicateEmailThrows() {
        UserRegistrationRequest req = buildRequest("Doctor");

        doThrow(new IllegalArgumentException("Email address is already in use by another user"))
                .when(validationService).validateEmailNotTaken("test@hms.com");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.registerUser(req));
        assertEquals("Email address is already in use by another user", ex.getMessage());
        verify(doctorRepository, never()).save(any());
    }

    @Test
    void testRegisterUser_DuplicateNicThrows() {
        UserRegistrationRequest req = buildRequest("Nurse");

        doNothing().when(validationService).validateEmailNotTaken(anyString());
        doThrow(new IllegalArgumentException("NIC is already registered to another user"))
                .when(validationService).validateNicNotTaken("200012345678V");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.registerUser(req));
        assertEquals("NIC is already registered to another user", ex.getMessage());
        verify(nurseRepository, never()).save(any());
    }

    @Test
    void testRegisterUser_DuplicatePhoneThrows() {
        UserRegistrationRequest req = buildRequest("Pharmacist");

        doNothing().when(validationService).validateEmailNotTaken(anyString());
        doNothing().when(validationService).validateNicNotTaken(anyString());
        doThrow(new IllegalArgumentException("Phone number is already registered to another user"))
                .when(validationService).validatePhoneNotTaken("0771234567");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.registerUser(req));
        assertEquals("Phone number is already registered to another user", ex.getMessage());
        verify(pharmacistRepository, never()).save(any());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // getUserProfile() — Doctor
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testGetUserProfile_Doctor_ReturnsAllFields() {
        Doctor doctor = new Doctor();
        doctor.setId(10L);
        doctor.setDoctorId("HMS-DOC-010");
        doctor.setName("Dr. Silva");
        doctor.setEmail("silva@hms.com");
        doctor.setPhone("0771111111");
        doctor.setSpecialization("Cardiology");
        doctor.setLicenseNumber("LIC-999");

        when(doctorRepository.findById(10L)).thenReturn(Optional.of(doctor));

        Map<String, Object> profile = service.getUserProfile(10L, "Doctor");

        assertEquals("HMS-DOC-010", profile.get("doctorId"));
        assertEquals("Dr. Silva", profile.get("name"));
        assertEquals("Cardiology", profile.get("specialization"));
        assertEquals(false, profile.get("mfaEnabled"));
        assertEquals(true, profile.get("emailVerified"));
    }

    @Test
    void testGetUserProfile_Doctor_NotFoundThrows() {
        when(doctorRepository.findById(99L)).thenReturn(Optional.empty());
        assertThrows(IllegalArgumentException.class,
                () -> service.getUserProfile(99L, "Doctor"));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // getUserProfile() — Nurse
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testGetUserProfile_Nurse_ReturnsAllFields() {
        Nurse nurse = new Nurse();
        nurse.setId(20L);
        nurse.setNurseId("HMS-NUR-020");
        nurse.setName("Nurse Perera");
        nurse.setNurseType("Head Nurse");
        nurse.setNurseCategory("Head Nurse");

        when(nurseRepository.findById(20L)).thenReturn(Optional.of(nurse));

        Map<String, Object> profile = service.getUserProfile(20L, "Nurse");

        assertEquals("HMS-NUR-020", profile.get("nurseId"));
        assertEquals("Head Nurse", profile.get("nurseType"));
    }

    @Test
    void testGetUserProfile_Nurse_DefaultsNurseTypeWhenNull() {
        Nurse nurse = new Nurse();
        nurse.setId(21L);
        nurse.setNurseId("HMS-NUR-021");
        nurse.setNurseType(null); // should default to "Normal Nurse"

        when(nurseRepository.findById(21L)).thenReturn(Optional.of(nurse));

        Map<String, Object> profile = service.getUserProfile(21L, "Nurse");
        assertEquals("Normal Nurse", profile.get("nurseType"));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // getUserProfile() — Pharmacist
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testGetUserProfile_Pharmacist_ReturnsAllFields() {
        Pharmacist pharmacist = new Pharmacist();
        pharmacist.setId(30L);
        pharmacist.setPharmacistId("HMS-PHR-030");
        pharmacist.setName("Pharm Nimal");
        pharmacist.setLicenseNumber("PLIC-007");

        when(pharmacistRepository.findById(30L)).thenReturn(Optional.of(pharmacist));

        Map<String, Object> profile = service.getUserProfile(30L, "Pharmacist");

        assertEquals("HMS-PHR-030", profile.get("pharmacistId"));
        assertEquals("PLIC-007", profile.get("licenseNumber"));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // getUserProfile() — Lab Technician
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testGetUserProfile_LabTechnician_ReturnsAllFields() {
        LabTechnician lt = new LabTechnician();
        lt.setId(40L);
        lt.setLabTechId("HMS-LAB-040");
        lt.setName("Lab Tech Kamal");
        lt.setAssignedLab("Pathology");

        when(labTechnicianRepository.findById(40L)).thenReturn(Optional.of(lt));

        Map<String, Object> profile = service.getUserProfile(40L, "Lab Technician");

        assertEquals("HMS-LAB-040", profile.get("labTechId"));
        assertEquals("Pathology", profile.get("assignedLab"));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // getUserProfile() — Receptionist
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testGetUserProfile_Receptionist_ReturnsAllFields() {
        Receptionist rec = new Receptionist();
        rec.setId(50L);
        rec.setReceptionistId("HMS-REC-050");
        rec.setName("Rec Amali");

        when(receptionistRepository.findById(50L)).thenReturn(Optional.of(rec));

        Map<String, Object> profile = service.getUserProfile(50L, "Receptionist");

        assertEquals("HMS-REC-050", profile.get("receptionistId"));
        assertEquals("Rec Amali", profile.get("name"));
    }

    @Test
    void testGetUserProfile_InvalidRoleThrows() {
        assertThrows(IllegalArgumentException.class,
                () -> service.getUserProfile(1L, "Unknown"));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // updateUserProfile() — Doctor (with User table sync)
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testUpdateUserProfile_Doctor_UpdatesFieldsAndSyncsUser() {
        Doctor doctor = new Doctor();
        doctor.setId(10L);
        doctor.setDoctorId("HMS-DOC-010");
        doctor.setName("Old Name");

        User loginUser = new User();
        loginUser.setUsername("HMS-DOC-010");
        loginUser.setFullName("Old Name");

        when(doctorRepository.findById(10L)).thenReturn(Optional.of(doctor));
        when(doctorRepository.save(any(Doctor.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.findByUsername("HMS-DOC-010")).thenReturn(Optional.of(loginUser));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserProfileUpdateRequest req = new UserProfileUpdateRequest();
        req.setRole("Doctor");
        req.setName("New Name");
        req.setEmail("new@hms.com");
        req.setPhone("0779999999");

        Map<String, Object> result = service.updateUserProfile(10L, req);

        assertEquals("Profile updated successfully for Doctor", result.get("message"));
        assertEquals("New Name", doctor.getName());
        assertEquals("new@hms.com", doctor.getEmail());
        // Login user fullName should also be synced
        assertEquals("New Name", loginUser.getFullName());
        verify(userRepository, times(1)).save(loginUser);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // updateUserProfile() — Nurse (category + ward update)
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testUpdateUserProfile_Nurse_UpdatesCategoryAndWard() {
        Nurse nurse = new Nurse();
        nurse.setId(20L);
        nurse.setNurseId("HMS-NUR-020");
        nurse.setNurseType("Normal Nurse");
        nurse.setWardNumber(null);

        when(nurseRepository.findById(20L)).thenReturn(Optional.of(nurse));
        when(nurseRepository.save(any(Nurse.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.findByUsername("HMS-NUR-020")).thenReturn(Optional.empty());

        UserProfileUpdateRequest req = new UserProfileUpdateRequest();
        req.setRole("Nurse");
        req.setNurseType("Head Nurse");
        req.setWardNumber("W-3");

        service.updateUserProfile(20L, req);

        assertEquals("Head Nurse", nurse.getNurseType());
        assertEquals("Head Nurse", nurse.getNurseCategory());
        assertEquals("W-3", nurse.getWardNumber());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // updateUserProfile() — Lab Technician (assignedLab update)
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testUpdateUserProfile_LabTechnician_UpdatesAssignedLab() {
        LabTechnician lt = new LabTechnician();
        lt.setId(40L);
        lt.setLabTechId("HMS-LAB-040");
        lt.setAssignedLab("Old Lab");

        when(labTechnicianRepository.findById(40L)).thenReturn(Optional.of(lt));
        when(labTechnicianRepository.save(any(LabTechnician.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.findByUsername("HMS-LAB-040")).thenReturn(Optional.empty());

        UserProfileUpdateRequest req = new UserProfileUpdateRequest();
        req.setRole("Lab Technician");
        req.setAssignedLab("Microbiology Lab");

        service.updateUserProfile(40L, req);

        assertEquals("Microbiology Lab", lt.getAssignedLab());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // updateUserProfile() — Receptionist
    // ─────────────────────────────────────────────────────────────────────────

    @Test
    void testUpdateUserProfile_Receptionist_UpdatesPhone() {
        Receptionist rec = new Receptionist();
        rec.setId(50L);
        rec.setReceptionistId("HMS-REC-050");
        rec.setPhone("0771234567");

        when(receptionistRepository.findById(50L)).thenReturn(Optional.of(rec));
        when(receptionistRepository.save(any(Receptionist.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.findByUsername("HMS-REC-050")).thenReturn(Optional.empty());

        UserProfileUpdateRequest req = new UserProfileUpdateRequest();
        req.setRole("Receptionist");
        req.setPhone("0779999999");

        service.updateUserProfile(50L, req);

        assertEquals("0779999999", rec.getPhone());
    }

    @Test
    void testUpdateUserProfile_InvalidRoleThrows() {
        UserProfileUpdateRequest req = new UserProfileUpdateRequest();
        req.setRole("Ghost");

        assertThrows(IllegalArgumentException.class,
                () -> service.updateUserProfile(1L, req));
    }
}

