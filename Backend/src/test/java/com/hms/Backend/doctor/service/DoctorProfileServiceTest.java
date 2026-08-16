package com.hms.Backend.doctor.service;

import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.ConsultationRoomRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.admin.repository.PasswordPolicyRepository;
import com.hms.Backend.login.repository.UserRepository;
import com.hms.Backend.login.model.User;
import com.hms.Backend.doctor.dto.DoctorProfileDto;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Tests for DoctorProfileService.
 *
 * Covers:
 *  - getDoctorProfile(): found, not found (returns null)
 *  - updateDoctorProfile(): field updates, not found throws
 *  - applyProfileUpdates(): only non-null fields applied
 *  - wardNumber defaulting to "ICU" when blank
 */
@ExtendWith(MockitoExtension.class)
@org.mockito.junit.jupiter.MockitoSettings(strictness = org.mockito.quality.Strictness.LENIENT)
class DoctorProfileServiceTest {

    @InjectMocks
    private DoctorProfileService service;

    @Mock private DoctorRepository doctorRepository;
    @Mock private ConsultationRoomRepository consultationRoomRepository;
    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordPolicyRepository passwordPolicyRepository;

    private Doctor buildDoctor(Long id, String doctorId, String name) {
        Doctor d = new Doctor();
        d.setId(id);
        d.setDoctorId(doctorId);
        d.setName(name);
        d.setEmail("dr@hms.com");
        d.setPhone("0771234567");
        d.setSpecialization("Cardiology");
        d.setWardNumber("Ward-1");
        return d;
    }

    // ─── getDoctorProfile ─────────────────────────────────────────────────────

    @Test
    void testGetDoctorProfile_Found_ReturnsMappedDto() {
        Doctor doctor = buildDoctor(1L, "HMS-DOC-001", "Dr. Silva");
        when(doctorRepository.findById(1L)).thenReturn(Optional.of(doctor));
        when(consultationRoomRepository.findByDoctorId("HMS-DOC-001")).thenReturn(Optional.empty());
        when(userRepository.findByUsername("HMS-DOC-001")).thenReturn(Optional.of(new User()));

        DoctorProfileDto result = service.getDoctorProfile(1L);

        assertNotNull(result);
        assertEquals("HMS-DOC-001", result.getDoctorCode());
        assertEquals("Dr. Silva", result.getFullName());
        assertEquals("Cardiology", result.getSpecialization());
        assertTrue(Boolean.TRUE.equals(result.getActive()));
    }

    @Test
    void testGetDoctorProfile_NotFound_ReturnsNull() {
        when(doctorRepository.findById(99L)).thenReturn(Optional.empty());

        DoctorProfileDto result = service.getDoctorProfile(99L);
        assertNull(result);
    }

    @Test
    void testGetDoctorProfile_NullId_ThrowsNPE() {
        assertThrows(NullPointerException.class, () -> service.getDoctorProfile(null));
    }

    // ─── updateDoctorProfile ──────────────────────────────────────────────────

    @Test
    void testUpdateDoctorProfile_UpdatesAllFields() {
        Doctor doctor = buildDoctor(1L, "HMS-DOC-001", "Old Name");
        when(doctorRepository.findById(1L)).thenReturn(Optional.of(doctor));
        when(doctorRepository.save(any(Doctor.class))).thenAnswer(inv -> inv.getArgument(0));
        when(consultationRoomRepository.findByDoctorId(anyString())).thenReturn(Optional.empty());
        when(userRepository.findByUsername("HMS-DOC-001")).thenReturn(Optional.of(new User()));

        DoctorProfileDto payload = new DoctorProfileDto();
        payload.setFullName("New Name");
        payload.setEmailAddress("new@hms.com");
        payload.setPhoneNumber("0779999999");
        payload.setSpecialization("Neurology");
        payload.setBio("Expert neurologist");
        payload.setQualifications("MBBS, MD");

        DoctorProfileDto result = service.updateDoctorProfile(1L, payload);

        assertEquals("New Name", result.getFullName());
        assertEquals("new@hms.com", result.getEmailAddress());
        assertEquals("0779999999", result.getPhoneNumber());
        assertEquals("Neurology", result.getSpecialization());
        verify(doctorRepository, times(1)).save(any(Doctor.class));
    }

    @Test
    void testUpdateDoctorProfile_NotFound_ThrowsRuntimeException() {
        when(doctorRepository.findById(99L)).thenReturn(Optional.empty());

        DoctorProfileDto payload = new DoctorProfileDto();
        payload.setFullName("Someone");

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> service.updateDoctorProfile(99L, payload));
        assertTrue(ex.getMessage().contains("Doctor not found with ID: 99"));
    }

    @Test
    void testUpdateDoctorProfile_NullFieldsNotOverwritten() {
        Doctor doctor = buildDoctor(1L, "HMS-DOC-001", "Original Name");
        doctor.setEmail("original@hms.com");

        when(doctorRepository.findById(1L)).thenReturn(Optional.of(doctor));
        when(doctorRepository.save(any(Doctor.class))).thenAnswer(inv -> inv.getArgument(0));
        when(consultationRoomRepository.findByDoctorId(anyString())).thenReturn(Optional.empty());
        when(userRepository.findByUsername("HMS-DOC-001")).thenReturn(Optional.of(new User()));

        // Provide only phone — name and email must remain unchanged
        DoctorProfileDto payload = new DoctorProfileDto();
        payload.setFullName(null);       // null → should NOT overwrite
        payload.setPhoneNumber("0777777777");

        service.updateDoctorProfile(1L, payload);

        assertEquals("Original Name", doctor.getName());
        assertEquals("original@hms.com", doctor.getEmail());
        assertEquals("0777777777", doctor.getPhone());
    }

    @Test
    void testUpdateDoctorProfile_WardNumberDefaultsToICU_WhenBlank() {
        Doctor doctor = buildDoctor(1L, "HMS-DOC-001", "Dr. Test");
        doctor.setWardNumber(""); // blank → should be set to ICU

        when(doctorRepository.findById(1L)).thenReturn(Optional.of(doctor));
        when(doctorRepository.save(any(Doctor.class))).thenAnswer(inv -> inv.getArgument(0));
        when(consultationRoomRepository.findByDoctorId(anyString())).thenReturn(Optional.empty());
        when(userRepository.findByUsername("HMS-DOC-001")).thenReturn(Optional.of(new User()));

        DoctorProfileDto payload = new DoctorProfileDto();
        payload.setFullName("Dr. Test");

        service.updateDoctorProfile(1L, payload);

        assertEquals("ICU", doctor.getWardNumber());
    }
}
