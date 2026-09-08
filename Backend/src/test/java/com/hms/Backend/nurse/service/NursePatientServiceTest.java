package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.NurseRoomAssignmentRepository;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.doctor.model.DoctorInpatient;
import com.hms.Backend.doctor.repository.DoctorInpatientRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.dto.NursePatientResponseDto;
import com.hms.Backend.nurse.model.NurseTransfer;
import com.hms.Backend.nurse.model.NurseVitals;
import com.hms.Backend.nurse.repository.NurseVitalsRepository;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import com.hms.Backend.receptionist.service.PatientCleanupService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class NursePatientServiceTest {

    @InjectMocks
    private NursePatientService nursePatientService;

    @Mock private InpatientRepository inpatientRepository;
    @Mock private PatientRegistrationRepository patientRegistrationRepository;
    @Mock private BedRepository bedRepository;
    @Mock private NurseVitalsRepository nurseVitalsRepository;
    @Mock private DoctorInpatientRepository doctorInpatientRepository;
    @Mock private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;
    @Mock private PatientCleanupService patientCleanupService;
    @Mock private NurseContextService nurseContextService;
    @Mock private NurseRepository nurseRepository;
    @Mock private com.hms.Backend.admin.repository.OutpatientRoomAssignmentRepository outpatientRoomAssignmentRepository;
    @Mock private com.hms.Backend.receptionist.repository.AppointmentManagementRepository appointmentManagementRepository;

    @Test
    void testGetPatientsForNurse_Admin_Success() {
        DoctorInpatient p = new DoctorInpatient();
        p.setPatientId("P100");
        p.setPatientName("Alice");
        p.setWard("WARD_A");

        when(doctorInpatientRepository.findActive()).thenReturn(Collections.singletonList(p));

        List<NursePatientResponseDto> result = nursePatientService.getPatientsForNurse("ADMIN");

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("Alice", result.get(0).getPatientName());
        verify(patientCleanupService, times(1)).autoDischargeExpiredAdmissions();
    }

    @Test
    void testGetPatientsForNurse_StaffNurse_Success() {
        NurseContextDto context = new NurseContextDto();
        context.setAssignedWardCode("WARD_B");

        DoctorInpatient p = new DoctorInpatient();
        p.setPatientId("P200");
        p.setPatientName("Bob");
        p.setWard("WARD_B");

        when(nurseContextService.getContextForNurse("nurse1")).thenReturn(context);
        when(nurseRepository.findByNurseId("nurse1")).thenReturn(Optional.of(new Nurse()));
        when(doctorInpatientRepository.findActiveByWard("WARD_B")).thenReturn(Collections.singletonList(p));

        List<NursePatientResponseDto> result = nursePatientService.getPatientsForNurse("nurse1");

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("Bob", result.get(0).getPatientName());
    }

    @Test
    void testTransferPatient_Success() {
        NurseTransfer transfer = new NurseTransfer();
        transfer.setPatientId("P100");
        transfer.setFromWard("WARD_A");
        transfer.setFromBed("101");
        transfer.setToWard("WARD_B");
        transfer.setToBed("202");

        Inpatient inpatient = new Inpatient();
        inpatient.setPatientId("P100");
        inpatient.setPatientName("Alice");
        inpatient.setDoctorName("Dr. House");

        Bed oldBed = new Bed();
        oldBed.setWardUnit("WARD_A");
        oldBed.setBedNumber(101);
        oldBed.setStatus("Occupied");

        Bed newBed = new Bed();
        newBed.setWardUnit("WARD_B");
        newBed.setBedNumber(202);
        newBed.setStatus("Available");

        DoctorInpatient docInpatient = new DoctorInpatient();
        docInpatient.setPatientId("P100");
        docInpatient.setPatientName("Alice");

        when(doctorInpatientRepository.findFirstByPatientIdOrderByIdDesc("P100")).thenReturn(Optional.of(docInpatient));
        when(inpatientRepository.findFirstByPatientIdAndStatusNotOrderByCreatedAtDesc("P100", "DISCHARGED"))
                .thenReturn(Optional.of(inpatient));
        when(bedRepository.findByWardUnitAndBedNumber("WARD_A", 101)).thenReturn(Optional.of(oldBed));
        when(bedRepository.findByWardUnitAndBedNumber("WARD_B", 202)).thenReturn(Optional.of(newBed));

        nursePatientService.transferPatient(transfer);

        assertEquals("WARD_B", inpatient.getWard());
        assertEquals("202", inpatient.getRoom());
        assertEquals("Available", oldBed.getStatus());
        assertNull(oldBed.getPatientName());
        assertEquals("Occupied", newBed.getStatus());
        assertEquals("Alice", newBed.getPatientName());

        verify(inpatientRepository, times(1)).save(inpatient);
        verify(bedRepository, times(1)).save(oldBed);
        verify(bedRepository, times(1)).save(newBed);
    }

    @Test
    void testTransferPatient_PatientNotFound_ThrowsException() {
        NurseTransfer transfer = new NurseTransfer();
        transfer.setPatientId("P100");

        when(doctorInpatientRepository.findFirstByPatientIdOrderByIdDesc("P100")).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            nursePatientService.transferPatient(transfer);
        });

        assertEquals("Patient not found in Doctor records", ex.getMessage());
    }

    @Test
    void testTransferPatient_TargetBedNotFound_ThrowsException() {
        NurseTransfer transfer = new NurseTransfer();
        transfer.setPatientId("P100");
        transfer.setFromWard("WARD_A");
        transfer.setFromBed("101");
        transfer.setToWard("WARD_B");
        transfer.setToBed("202");

        Inpatient inpatient = new Inpatient();
        Bed oldBed = new Bed();
        oldBed.setWardUnit("WARD_A");
        oldBed.setBedNumber(101);
        oldBed.setStatus("Occupied");

        DoctorInpatient docInpatient = new DoctorInpatient();
        docInpatient.setPatientId("P100");
        docInpatient.setPatientName("Alice");

        when(doctorInpatientRepository.findFirstByPatientIdOrderByIdDesc("P100")).thenReturn(Optional.of(docInpatient));
        when(inpatientRepository.findFirstByPatientIdAndStatusNotOrderByCreatedAtDesc("P100", "DISCHARGED"))
                .thenReturn(Optional.of(inpatient));
        when(bedRepository.findByWardUnitAndBedNumber("WARD_A", 101)).thenReturn(Optional.of(oldBed));
        when(bedRepository.findByWardUnitAndBedNumber("WARD_B", 202)).thenReturn(Optional.empty()); // Bed not found

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            nursePatientService.transferPatient(transfer);
        });

        assertEquals("Target bed not found: WARD_B - 202", ex.getMessage());
    }

    @Test
    void testTransferPatient_InvalidBedNumberFormat_ThrowsException() {
        NurseTransfer transfer = new NurseTransfer();
        transfer.setPatientId("P100");
        transfer.setFromWard("WARD_A");
        transfer.setFromBed("101");
        transfer.setToWard("WARD_B");
        transfer.setToBed("INVALID_BED"); // Invalid bed format

        Inpatient inpatient = new Inpatient();
        Bed oldBed = new Bed();
        oldBed.setWardUnit("WARD_A");
        oldBed.setBedNumber(101);
        oldBed.setStatus("Occupied");

        DoctorInpatient docInpatient = new DoctorInpatient();
        docInpatient.setPatientId("P100");
        docInpatient.setPatientName("Alice");

        when(doctorInpatientRepository.findFirstByPatientIdOrderByIdDesc("P100")).thenReturn(Optional.of(docInpatient));
        when(inpatientRepository.findFirstByPatientIdAndStatusNotOrderByCreatedAtDesc("P100", "DISCHARGED"))
                .thenReturn(Optional.of(inpatient));
        when(bedRepository.findByWardUnitAndBedNumber("WARD_A", 101)).thenReturn(Optional.of(oldBed));

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            nursePatientService.transferPatient(transfer);
        });

        assertEquals("Invalid target bed number: INVALID_BED", ex.getMessage());
    }

    @Test
    void testGetPatientById_ActiveInpatient() {
        Inpatient inpatient = new Inpatient();
        inpatient.setPatientId("P100");
        inpatient.setPatientName("Alice");

        when(inpatientRepository.findFirstByPatientIdAndStatusNotOrderByCreatedAtDesc("P100", "DISCHARGED"))
                .thenReturn(Optional.of(inpatient));

        NursePatientResponseDto dto = nursePatientService.getPatientById("P100");

        assertNotNull(dto);
        assertEquals("P100", dto.getPatientId());
        assertEquals("Alice", dto.getPatientName());
    }

    @Test
    void testGetPatientById_Outpatient() {
        PatientRegistration registration = new PatientRegistration();
        registration.setPatientId("P100");
        registration.setName("Alice");

        when(inpatientRepository.findFirstByPatientIdAndStatusNotOrderByCreatedAtDesc("P100", "DISCHARGED"))
                .thenReturn(Optional.empty());
        when(patientRegistrationRepository.findByPatientId("P100")).thenReturn(Optional.of(registration));

        NursePatientResponseDto dto = nursePatientService.getPatientById("P100");

        assertNotNull(dto);
        assertEquals("P100", dto.getPatientId());
        assertEquals("Alice", dto.getPatientName());
    }

    @Test
    void testSaveVitals() {
        NurseVitals vitals = new NurseVitals();
        vitals.setPatientId("P100");

        when(nurseVitalsRepository.save(vitals)).thenReturn(vitals);

        NurseVitals result = nursePatientService.saveVitals(vitals);

        assertNotNull(result);
        assertEquals("P100", result.getPatientId());
        verify(nurseVitalsRepository, times(1)).save(vitals);
    }

    @Test
    void testNormalOPDNurse_withActiveDoctorInRoom_returnsPatients() {
        String nurseId = "NUR-OPD";
        
        NurseContextDto context = new NurseContextDto();
        context.setAssignmentType("OUTPATIENT_NURSE");
        context.setAssignedDepartmentName("General OPD Room 1");
        lenient().when(nurseContextService.getContextForNurse(nurseId)).thenReturn(context);

        com.hms.Backend.admin.model.Nurse nurseObj = new com.hms.Backend.admin.model.Nurse();
        nurseObj.setNurseType("OUTPATIENT_NURSE");
        lenient().when(nurseRepository.findByNurseId(nurseId)).thenReturn(Optional.of(nurseObj));

        com.hms.Backend.admin.model.OutpatientRoomAssignment assignment = new com.hms.Backend.admin.model.OutpatientRoomAssignment();
        assignment.setRoomName("General OPD Room 1");
        assignment.setDoctorName("Dr. Smith");
        lenient().when(outpatientRoomAssignmentRepository.findActiveAssignmentsByDate(any(LocalDate.class))).thenReturn(Arrays.asList(assignment));

        com.hms.Backend.receptionist.model.PatientAppointment appt = new com.hms.Backend.receptionist.model.PatientAppointment();
        appt.setPatientId("P101");
        appt.setDoctorName("Dr. Smith");
        lenient().when(appointmentManagementRepository.findByAppointmentDateOrderByAppointmentTimeAsc(any(String.class))).thenReturn(Arrays.asList(appt));

        PatientRegistration reg = new PatientRegistration();
        reg.setPatientId("P101");
        reg.setName("John Doe");
        lenient().when(patientRegistrationRepository.findByPatientIdIn(anyList())).thenReturn(Arrays.asList(reg));
        lenient().when(patientRegistrationRepository.findByPatientId("P101")).thenReturn(Optional.of(reg));

        List<NursePatientResponseDto> result = nursePatientService.getPatientsForNurse(nurseId);
        
        assertEquals(1, result.size());
        assertEquals("P101", result.get(0).getPatientId());
        assertEquals("John Doe", result.get(0).getPatientName());
    }

    @Test
    void testNormalOPDNurse_withDoctorInAnotherRoom_returnsEmpty() {
        String nurseId = "NUR-OPD";
        
        NurseContextDto context = new NurseContextDto();
        context.setAssignmentType("OUTPATIENT_NURSE");
        context.setAssignedDepartmentName("General OPD Room 1");
        lenient().when(nurseContextService.getContextForNurse(nurseId)).thenReturn(context);

        com.hms.Backend.admin.model.OutpatientRoomAssignment assignment = new com.hms.Backend.admin.model.OutpatientRoomAssignment();
        assignment.setRoomName("Pediatrics Room 2");
        assignment.setDoctorName("Dr. Smith");
        lenient().when(outpatientRoomAssignmentRepository.findActiveAssignmentsByDate(any())).thenReturn(Arrays.asList(assignment));

        List<NursePatientResponseDto> result = nursePatientService.getPatientsForNurse(nurseId);
        
        assertEquals(0, result.size());
    }

    @Test
    void testNormalOPDNurse_withNoActiveDoctor_returnsEmpty() {
        String nurseId = "NUR-OPD";
        
        NurseContextDto context = new NurseContextDto();
        context.setAssignmentType("OUTPATIENT_NURSE");
        context.setAssignedDepartmentName("General OPD Room 1");
        lenient().when(nurseContextService.getContextForNurse(nurseId)).thenReturn(context);

        lenient().when(outpatientRoomAssignmentRepository.findActiveAssignmentsByDate(any())).thenReturn(Collections.emptyList());

        List<NursePatientResponseDto> result = nursePatientService.getPatientsForNurse(nurseId);
        
        assertEquals(0, result.size());
    }
}
