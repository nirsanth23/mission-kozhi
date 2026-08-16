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
import com.hms.Backend.admin.model.DoctorConsultationFee;
import com.hms.Backend.admin.repository.DoctorConsultationFeeRepository;
import com.hms.Backend.admin.repository.DoctorDutyConsultationRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.admin.repository.ConsultationRoomRepository;
import com.hms.Backend.admin.service.DoctorDutyFeeService;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.Map;

@ExtendWith(MockitoExtension.class)
class DoctorDutyFeeServiceTests {

    @InjectMocks
    private DoctorDutyFeeService service;

    @Mock
    private DoctorConsultationFeeRepository feeRepository;

    @Mock
    private DoctorRepository doctorRepository;

    @Mock
    private DoctorDutyConsultationRepository dutyRepository;

    @Mock
    private ConsultationRoomRepository consultationRoomRepository;

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void testUpsertDoctorConfigCreatesNewConfig() {
        String doctorName = "Alice";
        String specialization = "Cardiology";
        BigDecimal consultFee = BigDecimal.valueOf(500.00);
        BigDecimal followUpFee = BigDecimal.valueOf(250.00);
        BigDecimal emergencyFee = BigDecimal.valueOf(800.00);
        ArrayNode schedule = mapper.createArrayNode();
        String room = "Room 101";

        DoctorConsultationFee expectedSaved = new DoctorConsultationFee();
        expectedSaved.setId(1L);
        expectedSaved.setDoctorName(doctorName);
        expectedSaved.setSpecialization(specialization);
        expectedSaved.setConsultationFee(consultFee);
        expectedSaved.setFollowupFee(followUpFee);
        expectedSaved.setEmergencyFee(emergencyFee);

        when(feeRepository.findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(doctorName, specialization))
                .thenReturn(Optional.empty());
        when(feeRepository.save(any(DoctorConsultationFee.class))).thenReturn(expectedSaved);

        Map<String, Object> result = service.upsertDoctorConfig(doctorName, specialization, consultFee, followUpFee, emergencyFee, schedule, room);

        assertNotNull(result);
        assertEquals(doctorName, result.get("doctorName"));
        verify(feeRepository, times(1)).save(any(DoctorConsultationFee.class));
    }
}
