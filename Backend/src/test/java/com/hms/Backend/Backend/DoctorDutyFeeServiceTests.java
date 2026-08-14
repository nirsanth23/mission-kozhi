package com.hms.Backend.Backend;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.hms.Backend.admin.model.AdminDoctorFeeConfig;
import com.hms.Backend.admin.repository.AdminDoctorFeeConfigRepository;
import com.hms.Backend.admin.repository.AdminDoctorSlotOverrideRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.admin.service.DoctorDutyFeeService;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.Map;

@ExtendWith(MockitoExtension.class)
class DoctorDutyFeeServiceTests {

    @InjectMocks
    private DoctorDutyFeeService service;

    @Mock
    private AdminDoctorFeeConfigRepository configRepository;

    @Mock
    private DoctorRepository doctorRepository;

    @Mock
    private AdminDoctorSlotOverrideRepository overrideRepository;

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void testUpsertDoctorConfigCreatesNewConfig() {
        String doctorName = "Dr. Alice";
        String specialization = "Cardiology";
        BigDecimal consultFee = BigDecimal.valueOf(500.00);
        BigDecimal followUpFee = BigDecimal.valueOf(250.00);
        BigDecimal emergencyFee = BigDecimal.valueOf(800.00);
        ArrayNode schedule = mapper.createArrayNode();
        String room = "Room 101";

        AdminDoctorFeeConfig expectedSaved = new AdminDoctorFeeConfig();
        expectedSaved.setId(1L);
        expectedSaved.setDoctorName(doctorName);
        expectedSaved.setSpecialization(specialization);
        expectedSaved.setConsultationFee(consultFee);
        expectedSaved.setFollowUpFee(followUpFee);
        expectedSaved.setEmergencyFee(emergencyFee);
        expectedSaved.setRoomNumber(room);

        when(configRepository.findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(doctorName, specialization))
                .thenReturn(Optional.empty());
        when(configRepository.save(any(AdminDoctorFeeConfig.class))).thenReturn(expectedSaved);

        Map<String, Object> result = service.upsertDoctorConfig(doctorName, specialization, consultFee, followUpFee, emergencyFee, schedule, room);

        assertNotNull(result);
        assertEquals(doctorName, result.get("doctorName"));
        assertEquals(room, result.get("roomNumber"));
        verify(configRepository, times(1)).save(any(AdminDoctorFeeConfig.class));
    }
}
