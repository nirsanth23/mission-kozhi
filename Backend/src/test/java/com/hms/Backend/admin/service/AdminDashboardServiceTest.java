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
        // Freeze time to 2024-03
        try (MockedStatic<YearMonth> mockedYearMonth = Mockito.mockStatic(YearMonth.class)) {
            YearMonth fixedYearMonth = YearMonth.of(2024, 3);
            mockedYearMonth.when(YearMonth::now).thenReturn(fixedYearMonth);

            Inpatient currentMonthPatient = new Inpatient();
            currentMonthPatient.setAdmissionDate("2024-03-15");

            Inpatient currentMonthPatient2 = new Inpatient();
            currentMonthPatient2.setAdmissionDate("03/2024");

            Inpatient lastMonthPatient = new Inpatient();
            lastMonthPatient.setAdmissionDate("2024-02-28");

            Inpatient futurePatient = new Inpatient();
            futurePatient.setAdmissionDate("2024-04-01");

            Inpatient oldPatient = new Inpatient();
            oldPatient.setAdmissionDate("2023-03-15");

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
}
