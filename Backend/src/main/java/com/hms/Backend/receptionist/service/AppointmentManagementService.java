package com.hms.Backend.receptionist.service;

import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.receptionist.dto.AppointmentManagementDashboardDto;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.AppointmentManagementRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service for the Appointment Management dashboard page.
 * Composes data from existing appointments and doctor records.
 */
@Service
public class AppointmentManagementService {

    @Autowired
    private AppointmentManagementRepository appointmentManagementRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    /**
     * Returns a composed dashboard view for the Appointment Management page.
     * @param date  Selected date (yyyy-MM-dd). Defaults to today if null.
     * @param dept  Optional department/specialization filter.
     */
    public AppointmentManagementDashboardDto getDashboard(String date, String dept) {
        String targetDate = (date != null && !date.isEmpty()) ? date : LocalDate.now().toString();

        // 1. Fetch appointments for the selected date
        List<PatientAppointment> dayAppointments;
        if (dept != null && !dept.isEmpty() && !"All Departments".equalsIgnoreCase(dept)) {
            dayAppointments = appointmentManagementRepository.findByDateAndDepartment(targetDate, dept);
        } else {
            dayAppointments = appointmentManagementRepository.findByAppointmentDateOrderByAppointmentTimeAsc(targetDate);
        }

        // 2. Fetch all appointments (for the table)
        List<PatientAppointment> allAppointments = appointmentManagementRepository.findAll();

        // 3. Compose On-Duty Doctors list from appointments on target date
        List<Doctor> allDoctors = doctorRepository.findAll();
        Set<Long> activeDoctorIds = dayAppointments.stream()
                .filter(a -> a.getDoctor() != null)
                .map(a -> a.getDoctor().getId())
                .collect(Collectors.toSet());

        List<AppointmentManagementDashboardDto.DoctorStatusDto> onDutyDoctors = allDoctors.stream()
                .map(doc -> {
                    AppointmentManagementDashboardDto.DoctorStatusDto dto =
                            new AppointmentManagementDashboardDto.DoctorStatusDto();
                    dto.setId(doc.getId());
                    dto.setName(doc.getName());
                    dto.setSpecialization(doc.getSpecialization());
                    dto.setRoomNumber(doc.getWardNumber() != null ? doc.getWardNumber() : "—");
                    dto.setProfilePic(doc.getProfilePic());

                    long todaysAppts = dayAppointments.stream()
                            .filter(a -> a.getDoctor() != null && a.getDoctor().getId().equals(doc.getId()))
                            .count();
                    dto.setTodaysAppointments((int) todaysAppts);

                    // Determine status based on if doctor has appointments today
                    boolean hasCheckedIn = dayAppointments.stream()
                            .anyMatch(a -> a.getDoctor() != null
                                    && a.getDoctor().getId().equals(doc.getId())
                                    && "Checked In".equalsIgnoreCase(a.getStatus()));

                    if (hasCheckedIn) {
                        dto.setStatus("Busy");
                    } else if (activeDoctorIds.contains(doc.getId())) {
                        dto.setStatus("Available");
                    } else {
                        dto.setStatus("Offline");
                    }
                    return dto;
                })
                .sorted(Comparator.comparing(d -> {
                    switch (d.getStatus()) {
                        case "Available": return 0;
                        case "Busy": return 1;
                        default: return 2;
                    }
                }))
                .collect(Collectors.toList());

        // 4. Queue Status
        long waiting = dayAppointments.stream()
                .filter(a -> "Scheduled".equalsIgnoreCase(a.getStatus()))
                .count();
        long checkedIn = dayAppointments.stream()
                .filter(a -> "Checked In".equalsIgnoreCase(a.getStatus()))
                .count();
        long total = dayAppointments.size();
        double efficiency = total > 0 ? Math.round((checkedIn * 100.0 / total) * 10.0) / 10.0 : 0;

        AppointmentManagementDashboardDto.QueueStatusDto queueStatus =
                new AppointmentManagementDashboardDto.QueueStatusDto();
        queueStatus.setWaitingCount((int) waiting);
        queueStatus.setCheckedInCount((int) checkedIn);
        queueStatus.setScheduledCount((int) total);
        queueStatus.setEfficiencyPct(efficiency);

        // 5. Scheduling Alerts — detect conflicts (same doctor, same time, multiple bookings)
        List<AppointmentManagementDashboardDto.AlertDto> alerts = new ArrayList<>();
        Map<String, Long> slotCount = dayAppointments.stream()
                .filter(a -> a.getDoctor() != null && a.getAppointmentTime() != null)
                .collect(Collectors.groupingBy(
                        a -> a.getDoctor().getId() + "_" + a.getAppointmentTime(),
                        Collectors.counting()
                ));

        slotCount.forEach((key, count) -> {
            if (count > 1) {
                String[] parts = key.split("_");
                String time = parts.length > 1 ? parts[1] : "?";
                AppointmentManagementDashboardDto.AlertDto alert =
                        new AppointmentManagementDashboardDto.AlertDto();
                alert.setType("conflict");
                alert.setTitle("Conflict: " + time);
                alert.setMessage(count + " appointments booked for " + time + " today.");
                alerts.add(alert);
            }
        });

        // Cancelled appointments for today
        dayAppointments.stream()
                .filter(a -> "Cancelled".equalsIgnoreCase(a.getStatus()))
                .limit(3)
                .forEach(a -> {
                    AppointmentManagementDashboardDto.AlertDto alert =
                            new AppointmentManagementDashboardDto.AlertDto();
                    alert.setType("cancelled");
                    alert.setTitle("Cancelled Session");
                    alert.setMessage("Patient " + (a.getPatient() != null ? a.getPatient().getPatientId() : "unknown")
                            + " cancelled their appointment.");
                    alerts.add(alert);
                });

        // 6. Build and return the DTO
        AppointmentManagementDashboardDto dashboard = new AppointmentManagementDashboardDto();
        dashboard.setTodayAppointments(dayAppointments);
        dashboard.setAllAppointments(allAppointments);
        dashboard.setOnDutyDoctors(onDutyDoctors);
        dashboard.setQueueStatus(queueStatus);
        dashboard.setSchedulingAlerts(alerts);

        return dashboard;
    }

    /**
     * Returns a filtered list of all appointments.
     */
    public List<PatientAppointment> getFilteredAppointments(String date, String status) {
        if (date != null && !date.isEmpty() && status != null && !status.isEmpty()) {
            return appointmentManagementRepository.findByAppointmentDateAndStatus(date, status);
        } else if (date != null && !date.isEmpty()) {
            return appointmentManagementRepository.findByAppointmentDateOrderByAppointmentTimeAsc(date);
        } else if (status != null && !status.isEmpty()) {
            return appointmentManagementRepository.findByStatus(status);
        }
        return appointmentManagementRepository.findAll();
    }
}
