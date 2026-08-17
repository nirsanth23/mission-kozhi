package com.hms.Backend.admin.service;

import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.admin.dto.AdminDashboardSummaryDto;
import com.hms.Backend.admin.repository.*;
import com.hms.Backend.doctor.repository.DoctorLabRequestItemRepository;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.YearMonth;
import java.util.Arrays;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class AdminDashboardServiceTest {

    @Mock
    private InpatientRepository inpatientRepository;

    @Mock
    private DoctorLabRequestItemRepository labRequestItemRepository;

    @Mock
    private DoctorRepository doctorRepository;

    @Mock
    private PatientAppointmentRepository appointmentRepository;

    @Mock
    private DepartmentRepository departmentRepository;

    @InjectMocks
    private AdminDashboardService adminDashboardService;

    @Test
    public void testIsCurrentMonthWithMockedNow() {
        YearMonth currentYM = YearMonth.now();
        String currentMonthStr = String.format("%04d-%02d-15", currentYM.getYear(), currentYM.getMonthValue());
        String currentMonthStr2 = String.format("%02d/%04d", currentYM.getMonthValue(), currentYM.getYear());
        
        YearMonth lastYM = currentYM.minusMonths(1);
        String lastMonthStr = String.format("%04d-%02d-28", lastYM.getYear(), lastYM.getMonthValue());
        
        YearMonth futureYM = currentYM.plusMonths(1);
        String futureMonthStr = String.format("%04d-%02d-01", futureYM.getYear(), futureYM.getMonthValue());
        
        YearMonth oldYM = currentYM.minusYears(1);
        String oldMonthStr = String.format("%04d-%02d-15", oldYM.getYear(), oldYM.getMonthValue());

        Inpatient currentMonthPatient = new Inpatient();
        currentMonthPatient.setAdmissionDate(currentMonthStr);

        Inpatient currentMonthPatient2 = new Inpatient();
        currentMonthPatient2.setAdmissionDate(currentMonthStr2);

        Inpatient lastMonthPatient = new Inpatient();
        lastMonthPatient.setAdmissionDate(lastMonthStr);

        Inpatient futurePatient = new Inpatient();
        futurePatient.setAdmissionDate(futureMonthStr);

        Inpatient oldPatient = new Inpatient();
        oldPatient.setAdmissionDate(oldMonthStr);

        when(inpatientRepository.findAll()).thenReturn(Arrays.asList(
                currentMonthPatient, currentMonthPatient2, lastMonthPatient, futurePatient, oldPatient
        ));
        
        when(departmentRepository.findAll()).thenReturn(Collections.emptyList());
        when(inpatientRepository.findByStatusNot("DISCHARGED")).thenReturn(Collections.emptyList());
        when(appointmentRepository.findAll()).thenReturn(Collections.emptyList());
        when(doctorRepository.findAll()).thenReturn(Collections.emptyList());

        AdminDashboardSummaryDto summary = adminDashboardService.getDashboardSummary();
        
        // Should only count currentMonthPatient and currentMonthPatient2
        assertEquals(2, summary.getTotalAdmissions());
    }
}
