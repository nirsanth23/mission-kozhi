package com.hms.Backend.receptionist.service;

import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.model.DoctorDutyConsultation;
import com.hms.Backend.admin.repository.DoctorDutyConsultationRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.receptionist.dto.AppointmentManagementDashboardDto;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.AppointmentManagementRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AppointmentManagementService {

    @Autowired
    private AppointmentManagementRepository appointmentManagementRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private DoctorDutyConsultationRepository dutyConsultationRepository;

    private String format12To24(String timeStr) {
        if (timeStr == null || timeStr.isBlank()) return "";
        timeStr = timeStr.trim();
        java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("(?i)^(\\d{1,2}):(\\d{2})\\s*(AM|PM)?$").matcher(timeStr);
        if (!matcher.matches()) {
            return timeStr;
        }
        int h = Integer.parseInt(matcher.group(1));
        String min = matcher.group(2);
        String ampm = matcher.group(3);
        if (ampm != null) {
            if ("PM".equalsIgnoreCase(ampm) && h < 12) h += 12;
            if ("AM".equalsIgnoreCase(ampm) && h == 12) h = 0;
        }
        return String.format("%02d:%02d", h, Integer.parseInt(min));
    }

    public void syncPastAppointments() {
        String todayStr = LocalDate.now().toString();
        try {
            List<PatientAppointment> all = appointmentManagementRepository.findAll();
            List<DoctorDutyConsultation> allDuties = dutyConsultationRepository != null ? dutyConsultationRepository.findAll() : List.of();
            List<PatientAppointment> toSave = new ArrayList<>();

            for (PatientAppointment a : all) {
                // Cancel past scheduled appointments
                if ("Scheduled".equalsIgnoreCase(a.getStatus())) {
                    String d = a.getAppointmentDate();
                    if (d != null && !d.trim().isEmpty() && d.trim().compareTo(todayStr) < 0) {
                        a.setStatus("Cancelled");
                        toSave.add(a);
                        continue;
                    }
                }

                // Sync upcoming appointments with current doctor duty times
                if (a.getAppointmentDate() != null && a.getDoctorName() != null) {
                    try {
                        LocalDate date = LocalDate.parse(a.getAppointmentDate());
                        if (!date.isBefore(LocalDate.now())) {
                            String apptDay = date.getDayOfWeek().name();
                            String cleanDoc = a.getDoctorName().replaceAll("(?i)^Dr\\.\\s*", "").trim();

                            for (DoctorDutyConsultation duty : allDuties) {
                                if (duty.getIsOff() != null && duty.getIsOff()) continue;
                                if (duty.getDayOfWeek() == null || !duty.getDayOfWeek().equalsIgnoreCase(apptDay)) continue;

                                String dutyDoc = (duty.getDoctorName() != null ? duty.getDoctorName() : "").replaceAll("(?i)^Dr\\.\\s*", "").trim();
                                if (dutyDoc.equalsIgnoreCase(cleanDoc) && duty.getStartTime() != null && !duty.getStartTime().isBlank()) {
                                    String new24 = format12To24(duty.getStartTime());
                                    if (!new24.isBlank() && !new24.equals(a.getAppointmentTime())) {
                                        a.setAppointmentTime(new24);
                                        a.setUpdatedAt(LocalDateTime.now());
                                        toSave.add(a);
                                    }
                                    break;
                                }
                            }
                        }
                    } catch (Exception ignored) {}
                }
            }

            if (!toSave.isEmpty()) {
                appointmentManagementRepository.saveAll(toSave);
            }
        } catch (Exception e) {}
    }

    private boolean isDoctorDutyActiveOnDate(String doctorName, String appointmentDate, List<DoctorDutyConsultation> allDuties) {
        if (doctorName == null || appointmentDate == null || allDuties == null || allDuties.isEmpty()) {
            return true;
        }
        try {
            LocalDate date = LocalDate.parse(appointmentDate);
            String apptDay = date.getDayOfWeek().name();
            String cleanDoc = doctorName.replaceAll("(?i)^Dr\\.\\s*", "").trim();

            for (DoctorDutyConsultation duty : allDuties) {
                if (duty.getDayOfWeek() == null || !duty.getDayOfWeek().equalsIgnoreCase(apptDay)) continue;
                String dutyDoc = (duty.getDoctorName() != null ? duty.getDoctorName() : "").replaceAll("(?i)^Dr\\.\\s*", "").trim();
                if (dutyDoc.equalsIgnoreCase(cleanDoc)) {
                    if (Boolean.TRUE.equals(duty.getIsOff())) {
                        return false;
                    }
                    if (duty.getStartTime() == null || duty.getStartTime().isBlank()) {
                        return false;
                    }
                    return true;
                }
            }
        } catch (Exception ignored) {}
        return true;
    }

    public AppointmentManagementDashboardDto getDashboard(String date, String dept) {
        syncPastAppointments();
        String targetDate = (date != null && !date.isEmpty()) ? date : LocalDate.now().toString();

        List<PatientAppointment> rawDayAppointments;
        if (dept != null && !dept.isEmpty() && !"All Departments".equalsIgnoreCase(dept)) {
            rawDayAppointments = appointmentManagementRepository.findByDateAndDepartment(targetDate, dept);
        } else {
            rawDayAppointments = appointmentManagementRepository.findByAppointmentDateOrderByAppointmentTimeAsc(targetDate);
        }

        List<PatientAppointment> rawAllAppointments = appointmentManagementRepository.findAllByOrderByAppointmentDateDescAppointmentTimeAsc();
        List<DoctorDutyConsultation> allDuties = dutyConsultationRepository != null ? dutyConsultationRepository.findAll() : List.of();

        List<PatientAppointment> dayAppointments = rawDayAppointments.stream()
                .filter(a -> isDoctorDutyActiveOnDate(a.getDoctorName(), a.getAppointmentDate(), allDuties))
                .collect(Collectors.toList());

        List<PatientAppointment> allAppointments = rawAllAppointments.stream()
                .filter(a -> isDoctorDutyActiveOnDate(a.getDoctorName(), a.getAppointmentDate(), allDuties))
                .collect(Collectors.toList());

        List<Doctor> allDoctors = doctorRepository.findAll();
        Set<String> activeDoctorNames = dayAppointments.stream()
                .filter(a -> a.getDoctorName() != null)
                .map(a -> a.getDoctorName())
                .collect(Collectors.toSet());

        List<AppointmentManagementDashboardDto.DoctorStatusDto> onDutyDoctors = allDoctors.stream()
                .map(doc -> {
                    AppointmentManagementDashboardDto.DoctorStatusDto dto =
                            new AppointmentManagementDashboardDto.DoctorStatusDto();
                    dto.setId(doc.getId());
                    dto.setName(doc.getName());
                    dto.setSpecialization(doc.getSpecialization());
                    
                    String roomNumber = "101";
                    List<DoctorDutyConsultation> duties = dutyConsultationRepository.findByDoctorNameIgnoreCase(doc.getName());
                    if (!duties.isEmpty() && duties.get(0).getAssignedRoom() != null && !duties.get(0).getAssignedRoom().isEmpty()) {
                        roomNumber = duties.get(0).getAssignedRoom();
                    } else if (doc.getWardNumber() != null) {
                        roomNumber = doc.getWardNumber();
                    }
                    dto.setRoomNumber(roomNumber);
                    dto.setProfilePic(doc.getProfilePic());

                    long todaysAppts = dayAppointments.stream()
                            .filter(a -> a.getDoctorName() != null && a.getDoctorName().equalsIgnoreCase(doc.getName()))
                            .count();
                    dto.setTodaysAppointments((int) todaysAppts);

                    boolean hasCheckedIn = dayAppointments.stream()
                            .anyMatch(a -> a.getDoctorName() != null
                                    && a.getDoctorName().equalsIgnoreCase(doc.getName())
                                    && "Checked In".equalsIgnoreCase(a.getStatus()));

                    if (hasCheckedIn) {
                        dto.setStatus("Busy");
                    } else if (activeDoctorNames.contains(doc.getName())) {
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

        List<AppointmentManagementDashboardDto.AlertDto> alerts = new ArrayList<>();
        Map<String, Long> slotCount = dayAppointments.stream()
                .filter(a -> a.getDoctorName() != null && a.getAppointmentTime() != null)
                .collect(Collectors.groupingBy(
                        a -> a.getDoctorName() + "_" + a.getAppointmentTime(),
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

        dayAppointments.stream()
                .filter(a -> "Cancelled".equalsIgnoreCase(a.getStatus()))
                .limit(3)
                .forEach(a -> {
                    AppointmentManagementDashboardDto.AlertDto alert =
                            new AppointmentManagementDashboardDto.AlertDto();
                    alert.setType("cancelled");
                    alert.setTitle("Cancelled Session");
                    alert.setMessage("Patient " + (a.getPatientId() != null ? a.getPatientId() : "unknown")
                            + " cancelled their appointment.");
                    alerts.add(alert);
                });

        AppointmentManagementDashboardDto dashboard = new AppointmentManagementDashboardDto();
        dashboard.setTodayAppointments(dayAppointments);
        dashboard.setAllAppointments(allAppointments);
        dashboard.setOnDutyDoctors(onDutyDoctors);
        dashboard.setQueueStatus(queueStatus);
        dashboard.setSchedulingAlerts(alerts);

        return dashboard;
    }

    public List<PatientAppointment> getFilteredAppointments(String date, String status) {
        syncPastAppointments();
        List<PatientAppointment> list;
        if (date != null && !date.isEmpty() && status != null && !status.isEmpty()) {
            list = appointmentManagementRepository.findByAppointmentDateAndStatus(date, status);
        } else if (date != null && !date.isEmpty()) {
            list = appointmentManagementRepository.findByAppointmentDateOrderByAppointmentTimeAsc(date);
        } else if (status != null && !status.isEmpty()) {
            list = appointmentManagementRepository.findByStatus(status);
        } else {
            list = appointmentManagementRepository.findAllByOrderByAppointmentDateDescAppointmentTimeAsc();
        }
        List<DoctorDutyConsultation> allDuties = dutyConsultationRepository != null ? dutyConsultationRepository.findAll() : List.of();
        return list.stream()
                .filter(a -> isDoctorDutyActiveOnDate(a.getDoctorName(), a.getAppointmentDate(), allDuties))
                .collect(Collectors.toList());
    }
}
