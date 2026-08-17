package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.AdminDashboardAlertDto;
import com.hms.Backend.admin.dto.AdminDashboardSummaryDto;
import com.hms.Backend.admin.dto.DepartmentPerformanceDto;
import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.model.BloodUnit;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.model.InventoryItem;
import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import com.hms.Backend.admin.repository.BloodUnitRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.admin.repository.InventoryItemRepository;
import com.hms.Backend.doctor.repository.DoctorLabRequestItemRepository;
import com.hms.Backend.lab.model.LabInventoryAlert;
import com.hms.Backend.lab.repository.LabInventoryAlertRepository;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminDashboardService {

    @Autowired
    private InpatientRepository inpatientRepository;

    @Autowired
    private DoctorLabRequestItemRepository labRequestItemRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private PatientAppointmentRepository appointmentRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private BloodUnitRepository bloodUnitRepository;

    @Autowired
    private InventoryItemRepository inventoryItemRepository;

    @Autowired
    private AdminNotificationRepository notificationRepository;

    @Autowired
    private LabInventoryAlertRepository labInventoryAlertRepository;

    @Transactional(readOnly = true)
    public AdminDashboardSummaryDto getDashboardSummary() {
        // A1. Total Admissions (Current month, fallback to total ever)
        long totalAdmissions;
        try {
            List<Inpatient> allInpatients = inpatientRepository.findAll();
            long currentMonthAdmissions = 0;
            for (Inpatient ip : allInpatients) {
                if (isCurrentMonth(ip.getAdmissionDate())) {
                    currentMonthAdmissions++;
                }
            }
            totalAdmissions = currentMonthAdmissions;
        } catch (Exception e) {
            totalAdmissions = inpatientRepository.count();
        }

        // A4. Pending Lab Reports split
        long pendingLabUrgent = labRequestItemRepository.countByStatusNotAndEmergency("COMPLETED", true);
        long pendingLabRoutine = labRequestItemRepository.countByStatusNotAndEmergency("COMPLETED", false);

        // A5. Active Lab Tests
        long activeLabTests = labRequestItemRepository.countByStatus("IN_PROGRESS")
                + labRequestItemRepository.countByStatus("SAMPLE_COLLECTED")
                + labRequestItemRepository.countByStatus("PROCESSING");

        // B2. Department performance calculations
        List<Department> departments = departmentRepository.findAll();
        List<Inpatient> admittedInpatients = inpatientRepository.findByStatusNot("DISCHARGED");
        List<PatientAppointment> allAppointments = appointmentRepository.findAll();
        List<Doctor> allDoctors = doctorRepository.findAll();

        List<DepartmentPerformanceDto> deptPerformances = new ArrayList<>();
        for (Department dept : departments) {
            // Count Inpatients
            int inPatientsCount = 0;
            for (Inpatient ip : admittedInpatients) {
                boolean wardMatch = false;
                if (dept.getWards() != null) {
                    for (Ward w : dept.getWards()) {
                        if (w.getName() != null && w.getName().equalsIgnoreCase(ip.getWard())) {
                            wardMatch = true;
                            break;
                        }
                    }
                }
                if (wardMatch || matchesDepartment(ip.getWard(), dept.getName())) {
                    inPatientsCount++;
                }
            }

            // Count Outpatients (Appointments)
            int outPatientsCount = 0;
            for (PatientAppointment appt : allAppointments) {
                if (matchesDepartment(appt.getDepartment(), dept.getName())) {
                    outPatientsCount++;
                }
            }

            // Count Physicians (Doctors)
            int physiciansCount = 0;
            for (Doctor doc : allDoctors) {
                if (matchesDepartment(doc.getSpecialization(), dept.getName())) {
                    physiciansCount++;
                }
            }

            deptPerformances.add(DepartmentPerformanceDto.builder()
                    .name(dept.getName())
                    .inPatients(inPatientsCount)
                    .outPatients(outPatientsCount)
                    .physicians(physiciansCount)
                    .waitTime("N/A")
                    .build());
        }

        return AdminDashboardSummaryDto.builder()
                .totalAdmissions(totalAdmissions)
                .pendingLabUrgent(pendingLabUrgent)
                .pendingLabRoutine(pendingLabRoutine)
                .activeLabTests(activeLabTests)
                .departments(deptPerformances)
                .build();
    }

    @Transactional
    public List<AdminDashboardAlertDto> getDashboardAlerts() {
        List<AdminDashboardAlertDto> activeAlerts = new ArrayList<>();

        // Fetch existing unread system notifications (pre-fetched to check deduplication)
        List<AdminNotification> unreadNotifications = notificationRepository.findByIsReadOrderByCreatedAtDesc(false);
        Map<String, AdminNotification> unreadNotifMap = unreadNotifications.stream()
                .filter(n -> "SYSTEM_ALERT".equals(n.getType()))
                .collect(Collectors.toMap(AdminNotification::getTitle, n -> n, (existing, replacement) -> existing));

        // Set to track titles of alerts currently triggered in this evaluation run
        Set<String> activeAlertTitles = new HashSet<>();

        // 1. Blood Bank low stock
        List<BloodUnit> allBloodUnits = bloodUnitRepository.findAll();
        Map<String, Integer> componentStock = new HashMap<>();
        // Set up component types
        List<String> componentTypes = Arrays.asList("Whole Blood", "Packed RBC", "Platelets", "Fresh Plasma", "Cryoprecipitate");
        for (String type : componentTypes) {
            componentStock.put(type, 0);
        }
        for (BloodUnit unit : allBloodUnits) {
            String cType = unit.getComponentType();
            String status = unit.getStatus();
            if (cType != null && status != null && !status.equalsIgnoreCase("Discarded") 
                    && !status.equalsIgnoreCase("Issued") && !status.equalsIgnoreCase("Transferred")) {
                // Find matching component type in our list
                for (String standardType : componentTypes) {
                    if (standardType.equalsIgnoreCase(cType.trim())) {
                        int qty = unit.getQuantity() != null ? unit.getQuantity() : 1;
                        componentStock.put(standardType, componentStock.get(standardType) + qty);
                        break;
                    }
                }
            }
        }

        for (String component : componentTypes) {
            int stock = componentStock.get(component);
            String title = "Blood Bank: " + component + " critically low";
            if (stock < 30) {
                activeAlertTitles.add(title);
                AdminNotification notif = unreadNotifMap.get(title);
                if (notif == null) {
                    // Create new notification
                    notif = new AdminNotification();
                    notif.setTitle(title);
                    notif.setMessage("Available units: " + stock + " (below threshold of 30).");
                    notif.setType("SYSTEM_ALERT");
                    notif.setRead(false);
                    notif.setCreatedAt(LocalDateTime.now());
                    notif = notificationRepository.save(notif);
                }
                activeAlerts.add(AdminDashboardAlertDto.builder()
                        .id(notif.getId())
                        .title(notif.getTitle())
                        .message(notif.getMessage())
                        .severity("critical")
                        .acknowledged(false)
                        .source("BLOOD_BANK")
                        .createdAt(notif.getCreatedAt())
                        .build());
            }
        }

        // 2. Inventory critical/low stock
        List<InventoryItem> allItems = inventoryItemRepository.findAll();
        List<InventoryItem> lowStockItems = allItems.stream()
                .filter(item -> item.getStock() != null && item.getStock() < 100)
                .sorted(Comparator.comparingInt(item -> item.getStock() != null ? item.getStock() : 0))
                .limit(5)
                .collect(Collectors.toList());

        for (InventoryItem item : lowStockItems) {
            int stock = item.getStock();
            boolean isCritical = stock == 0;
            String severity = isCritical ? "critical" : "warning";
            String prefix = isCritical ? "Inventory Critical Stock: " : "Inventory Low Stock: ";
            String title = prefix + item.getName();
            String msg = isCritical 
                    ? "Item " + item.getName() + " is completely out of stock (SKU: " + item.getSku() + ")."
                    : "Item " + item.getName() + " is low on stock: " + stock + " units remaining (SKU: " + item.getSku() + ").";
            
            activeAlertTitles.add(title);
            AdminNotification notif = unreadNotifMap.get(title);
            if (notif == null) {
                notif = new AdminNotification();
                notif.setTitle(title);
                notif.setMessage(msg);
                notif.setType("SYSTEM_ALERT");
                notif.setRead(false);
                notif.setCreatedAt(LocalDateTime.now());
                notif = notificationRepository.save(notif);
            }
            activeAlerts.add(AdminDashboardAlertDto.builder()
                    .id(notif.getId())
                    .title(notif.getTitle())
                    .message(notif.getMessage())
                    .severity(severity)
                    .acknowledged(false)
                    .source("INVENTORY")
                    .createdAt(notif.getCreatedAt())
                    .build());
        }

        // Auto-resolve (mark as read) any system alerts that are no longer triggered in this run
        for (AdminNotification notif : unreadNotifications) {
            if ("SYSTEM_ALERT".equals(notif.getType()) && !activeAlertTitles.contains(notif.getTitle())) {
                notif.setRead(true);
                notificationRepository.save(notif);
            }
        }

        // 3. Lab inventory alerts
        List<LabInventoryAlert> labAlerts = labInventoryAlertRepository.findByIsAcknowledgedFalse();
        for (LabInventoryAlert la : labAlerts) {
            String severity = "CRITICAL".equalsIgnoreCase(la.getAlertType()) ? "critical" : "warning";
            activeAlerts.add(AdminDashboardAlertDto.builder()
                    .id(la.getId())
                    .title("Lab Inventory: " + la.getItemName() + " (" + la.getLabCategory() + ")")
                    .message(la.getAlertMessage())
                    .severity(severity)
                    .acknowledged(false)
                    .source("LAB")
                    .createdAt(la.getCreatedAt() != null ? la.getCreatedAt() : LocalDateTime.now())
                    .build());
        }

        // Sort all active alerts by createdAt descending
        activeAlerts.sort((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()));

        return activeAlerts;
    }

    boolean isCurrentMonth(String dateStr) {
        if (dateStr == null || dateStr.trim().isEmpty()) {
            return false;
        }
        String clean = dateStr.trim();
        
        java.time.YearMonth currentYM = java.time.YearMonth.now();
        int currentYear = currentYM.getYear();
        int currentMonth = currentYM.getMonthValue();
        
        String yearStr = String.valueOf(currentYear);
        String monthStr = String.format("%02d", currentMonth);
        
        // Regex or contains check for dynamic current year/month
        if (clean.contains(yearStr + "-" + monthStr) || clean.contains(yearStr + "/" + monthStr) || 
            clean.contains(monthStr + "-" + yearStr) || clean.contains(monthStr + "/" + yearStr)) {
            return true;
        }
        try {
            java.time.LocalDate date = java.time.LocalDate.parse(clean);
            return date.getYear() == currentYear && date.getMonthValue() == currentMonth;
        } catch (Exception e1) {
            try {
                java.time.LocalDateTime dateTime = java.time.LocalDateTime.parse(clean);
                return dateTime.getYear() == currentYear && dateTime.getMonthValue() == currentMonth;
            } catch (Exception e2) {
                try {
                    java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
                    java.time.LocalDate date = java.time.LocalDate.parse(clean, dtf);
                    return date.getYear() == currentYear && date.getMonthValue() == currentMonth;
                } catch (Exception e3) {
                    try {
                        java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("MM/dd/yyyy");
                        java.time.LocalDate date = java.time.LocalDate.parse(clean, dtf);
                        return date.getYear() == currentYear && date.getMonthValue() == currentMonth;
                    } catch (Exception e4) {
                        throw new IllegalArgumentException("Unable to parse date: " + dateStr);
                    }
                }
            }
        }
    }

    private boolean matchesDepartment(String value, String deptName) {
        if (value == null || deptName == null) return false;
        String vClean = value.toLowerCase().trim();
        String dClean = deptName.toLowerCase().trim();
        
        // Specially handle ICU / Intensive Care
        if ((vClean.contains("icu") || vClean.contains("intensive care")) && 
            (dClean.contains("icu") || dClean.contains("intensive care"))) {
            return true;
        }

        // Remove common words
        String[] stopWords = {"department", "unit", "centre", "center", "clinic", "intensive care", "icu"};
        for (String stopWord : stopWords) {
            vClean = vClean.replace(stopWord, "");
            dClean = dClean.replace(stopWord, "");
        }
        vClean = vClean.trim();
        dClean = dClean.trim();
        
        if (vClean.isEmpty() || dClean.isEmpty()) return false;
        
        return vClean.contains(dClean) || dClean.contains(vClean);
    }
}
