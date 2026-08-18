package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.AdminDashboardAlertDto;
import com.hms.Backend.admin.dto.AdminDashboardSummaryDto;
import com.hms.Backend.admin.dto.DepartmentPerformanceDto;
import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.model.BloodUnit;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.model.InventoryItem;
import com.hms.Backend.admin.model.AdminInventoryMedicine;
import com.hms.Backend.admin.model.AdminInventoryMedicineStock;
import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import com.hms.Backend.admin.repository.AdminInventoryMedicineRepository;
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
    private com.hms.Backend.doctor.repository.DoctorInpatientRepository doctorInpatientRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.PatientRegistrationRepository patientRegistrationRepository;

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
    private AdminInventoryMedicineRepository adminInventoryMedicineRepository;

    @Autowired
    private AdminNotificationRepository notificationRepository;

    @Autowired
    private LabInventoryAlertRepository labInventoryAlertRepository;

    @Autowired
    private com.hms.Backend.admin.repository.AuditLogRepository auditLogRepository;

    @Autowired
    private com.hms.Backend.admin.repository.NurseRepository nurseRepository;

    @Autowired
    private com.hms.Backend.admin.repository.ReceptionistRepository receptionistRepository;

    @Autowired
    private com.hms.Backend.admin.repository.LabTechnicianRepository labTechnicianRepository;

    @Autowired
    private com.hms.Backend.admin.repository.PharmacistRepository pharmacistRepository;

    @Transactional(readOnly = true)
    public Map<String, Object> getStaffAvailabilitySummary() {
        Map<String, Object> response = new HashMap<>();
        
        long totalAvail = 0, totalUnavail = 0;
        List<Map<String, Object>> byRole = new ArrayList<>();
        
        // Doctors
        long docAvail = 0, docUnavail = 0;
        for (Doctor d : doctorRepository.findAll()) {
            if ("Available".equalsIgnoreCase(d.getStatus())) docAvail++; else docUnavail++;
        }
        totalAvail += docAvail; totalUnavail += docUnavail;
        byRole.add(Map.of("role", "Doctors", "available", docAvail, "unavailable", docUnavail, "total", docAvail + docUnavail));
        
        // Nurses
        long nurAvail = 0, nurUnavail = 0;
        for (com.hms.Backend.admin.model.Nurse n : nurseRepository.findAll()) {
            if ("Available".equalsIgnoreCase(n.getStatus())) nurAvail++; else nurUnavail++;
        }
        totalAvail += nurAvail; totalUnavail += nurUnavail;
        byRole.add(Map.of("role", "Nurses", "available", nurAvail, "unavailable", nurUnavail, "total", nurAvail + nurUnavail));
        
        // Receptionists
        long recAvail = 0, recUnavail = 0;
        for (com.hms.Backend.admin.model.Receptionist r : receptionistRepository.findAll()) {
            if ("Available".equalsIgnoreCase(r.getStatus())) recAvail++; else recUnavail++;
        }
        totalAvail += recAvail; totalUnavail += recUnavail;
        byRole.add(Map.of("role", "Receptionists", "available", recAvail, "unavailable", recUnavail, "total", recAvail + recUnavail));
        
        // Lab Technicians
        long labAvail = 0, labUnavail = 0;
        for (com.hms.Backend.admin.model.LabTechnician l : labTechnicianRepository.findAll()) {
            if ("Available".equalsIgnoreCase(l.getStatus())) labAvail++; else labUnavail++;
        }
        totalAvail += labAvail; totalUnavail += labUnavail;
        byRole.add(Map.of("role", "Lab Technicians", "available", labAvail, "unavailable", labUnavail, "total", labAvail + labUnavail));
        
        // Pharmacists
        long phaAvail = 0, phaUnavail = 0;
        for (com.hms.Backend.admin.model.Pharmacist p : pharmacistRepository.findAll()) {
            if ("Available".equalsIgnoreCase(p.getStatus())) phaAvail++; else phaUnavail++;
        }
        totalAvail += phaAvail; totalUnavail += phaUnavail;
        byRole.add(Map.of("role", "Pharmacists", "available", phaAvail, "unavailable", phaUnavail, "total", phaAvail + phaUnavail));
        
        response.put("total", Map.of("available", totalAvail, "unavailable", totalUnavail, "total", totalAvail + totalUnavail));
        response.put("byRole", byRole);
        return response;
    }

    @Autowired
    private com.hms.Backend.admin.repository.AdminTransactionRepository adminTransactionRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.ConsultationBillingRepository consultationBillingRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.InpatientBillingRepository inpatientBillingRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.LabBillingRepository labBillingRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.LabTestPaymentRepository labTestPaymentRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.NurseServicePaymentRepository nurseServicePaymentRepository;

    @Autowired
    private com.hms.Backend.pharmacist.repository.PrescriptionRepository prescriptionRepository;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAdmissionsTrend(int days) {
        java.time.LocalDate today = java.time.LocalDate.now();
        java.time.LocalDate startDate = today.minusDays(days - 1);
        
        Map<java.time.LocalDate, Integer> counts = new HashMap<>();
        for (int i = 0; i < days; i++) {
            counts.put(startDate.plusDays(i), 0);
        }

        // 1. Receptionist Inpatient Admissions
        if (inpatientRepository != null) {
            for (Inpatient ip : inpatientRepository.findAll()) {
                java.time.LocalDate date = parseDateSafely(ip.getAdmissionDate());
                if (date == null && ip.getCreatedAt() != null) {
                    date = ip.getCreatedAt().toLocalDate();
                }
                if (date != null && !date.isBefore(startDate) && !date.isAfter(today)) {
                    counts.put(date, counts.getOrDefault(date, 0) + 1);
                }
            }
        }

        // 2. Doctor Inpatient Admissions
        if (doctorInpatientRepository != null) {
            for (com.hms.Backend.doctor.model.DoctorInpatient dip : doctorInpatientRepository.findAll()) {
                java.time.LocalDate date = parseDateSafely(dip.getAdmissionDate());
                if (date != null && !date.isBefore(startDate) && !date.isAfter(today)) {
                    counts.put(date, counts.getOrDefault(date, 0) + 1);
                }
            }
        }

        // 3. Patient Registrations (Outpatient registrations)
        if (patientRegistrationRepository != null) {
            for (com.hms.Backend.receptionist.model.PatientRegistration pr : patientRegistrationRepository.findAll()) {
                java.time.LocalDate date = parseDateSafely(pr.getCreatedAt() != null ? pr.getCreatedAt().toString() : null);
                if (date != null && !date.isBefore(startDate) && !date.isAfter(today)) {
                    counts.put(date, counts.getOrDefault(date, 0) + 1);
                }
            }
        }

        List<Map<String, Object>> trend = new ArrayList<>();
        for (int i = 0; i < days; i++) {
            java.time.LocalDate date = startDate.plusDays(i);
            Map<String, Object> entry = new HashMap<>();
            entry.put("date", date.toString());
            entry.put("count", counts.get(date));
            trend.add(entry);
        }
        return trend;
    }

    private java.time.LocalDate parseDateSafely(String str) {
        if (str == null || str.trim().isEmpty()) return null;
        String adm = str.trim();
        try {
            if (adm.contains("T")) {
                return java.time.LocalDate.parse(adm.split("T")[0]);
            } else if (adm.contains("-") && adm.length() >= 10) {
                return java.time.LocalDate.parse(adm.substring(0, 10));
            } else if (adm.contains("/")) {
                String[] parts = adm.split("/");
                if (parts[0].length() == 4) {
                    return java.time.LocalDate.of(Integer.parseInt(parts[0]), Integer.parseInt(parts[1]), Integer.parseInt(parts[2]));
                } else if (parts.length >= 3 && parts[2].length() == 4) {
                    return java.time.LocalDate.of(Integer.parseInt(parts[2]), Integer.parseInt(parts[1]), Integer.parseInt(parts[0]));
                }
            }
        } catch (Exception ignored) {}
        return null;
    }

    @Transactional(readOnly = true)
    public Map<String, java.math.BigDecimal> getRevenueByMethod() {
        java.math.BigDecimal cash = java.math.BigDecimal.ZERO;
        java.math.BigDecimal card = java.math.BigDecimal.ZERO;
        
        // 1. Consultation Billing (Receptionist) - ONLY PAID
        if (consultationBillingRepository != null) {
            for (com.hms.Backend.receptionist.model.ConsultationBilling cb : consultationBillingRepository.findAll()) {
                boolean isPaid = "paid".equalsIgnoreCase(cb.getStatus()) || (!"-".equals(cb.getMethod()) && cb.getMethod() != null && !cb.getMethod().trim().isEmpty() && !"pending".equalsIgnoreCase(cb.getStatus()));
                if (isPaid && cb.getAmount() != null && cb.getAmount() > 0) {
                    java.math.BigDecimal amt = java.math.BigDecimal.valueOf(cb.getAmount());
                    String method = cb.getMethod() != null ? cb.getMethod().trim().toLowerCase() : "";
                    if (method.contains("cash")) {
                        cash = cash.add(amt);
                    } else if (!method.equals("-") && !method.isEmpty()) {
                        card = card.add(amt);
                    }
                }
            }
        }

        // 2. Inpatient Billing (Receptionist) - ONLY PAID
        if (inpatientBillingRepository != null) {
            for (com.hms.Backend.receptionist.model.InpatientBilling ib : inpatientBillingRepository.findAll()) {
                boolean isPaid = "paid".equalsIgnoreCase(ib.getStatus()) || (ib.getPaidDate() != null && !ib.getPaidDate().trim().isEmpty());
                if (isPaid && ib.getTotalAmount() != null && ib.getTotalAmount().compareTo(java.math.BigDecimal.ZERO) > 0) {
                    String method = ib.getPaymentMethod() != null ? ib.getPaymentMethod().trim().toLowerCase() : "";
                    if (method.contains("cash")) {
                        cash = cash.add(ib.getTotalAmount());
                    } else if (!method.equals("-") && !method.isEmpty()) {
                        card = card.add(ib.getTotalAmount());
                    }
                }
            }
        }

        // 3. Lab Billing (Receptionist) - ONLY PAID
        if (labBillingRepository != null) {
            for (com.hms.Backend.receptionist.model.LabBilling lb : labBillingRepository.findAll()) {
                boolean isPaid = "paid".equalsIgnoreCase(lb.getStatus()) || (!"-".equals(lb.getMethod()) && lb.getMethod() != null && !lb.getMethod().trim().isEmpty() && !"pending".equalsIgnoreCase(lb.getStatus()));
                if (isPaid && lb.getAmount() != null && lb.getAmount() > 0) {
                    java.math.BigDecimal amt = java.math.BigDecimal.valueOf(lb.getAmount());
                    String method = lb.getMethod() != null ? lb.getMethod().trim().toLowerCase() : "";
                    if (method.contains("cash")) {
                        cash = cash.add(amt);
                    } else if (!method.equals("-") && !method.isEmpty()) {
                        card = card.add(amt);
                    }
                }
            }
        }

        // 4. Lab Test Payment (Receptionist) - ONLY PAID
        if (labTestPaymentRepository != null) {
            for (com.hms.Backend.receptionist.model.LabTestPayment ltp : labTestPaymentRepository.findAll()) {
                boolean isPaid = "paid".equalsIgnoreCase(ltp.getStatus()) || (!"-".equals(ltp.getMethod()) && ltp.getMethod() != null && !ltp.getMethod().trim().isEmpty() && !"pending".equalsIgnoreCase(ltp.getStatus()));
                if (isPaid && ltp.getAmount() != null && ltp.getAmount() > 0) {
                    java.math.BigDecimal amt = java.math.BigDecimal.valueOf(ltp.getAmount());
                    String method = ltp.getMethod() != null ? ltp.getMethod().trim().toLowerCase() : "";
                    if (method.contains("cash")) {
                        cash = cash.add(amt);
                    } else if (!method.equals("-") && !method.isEmpty()) {
                        card = card.add(amt);
                    }
                }
            }
        }

        // 5. Nurse Service Payment (Receptionist) - ONLY PAID
        if (nurseServicePaymentRepository != null) {
            for (com.hms.Backend.receptionist.model.NurseServicePayment nsp : nurseServicePaymentRepository.findAll()) {
                boolean isPaid = "paid".equalsIgnoreCase(nsp.getStatus()) || (!"-".equals(nsp.getMethod()) && nsp.getMethod() != null && !nsp.getMethod().trim().isEmpty() && !"pending".equalsIgnoreCase(nsp.getStatus()));
                if (isPaid && nsp.getAmount() != null && nsp.getAmount() > 0) {
                    java.math.BigDecimal amt = java.math.BigDecimal.valueOf(nsp.getAmount());
                    String method = nsp.getMethod() != null ? nsp.getMethod().trim().toLowerCase() : "";
                    if (method.contains("cash")) {
                        cash = cash.add(amt);
                    } else if (!method.equals("-") && !method.isEmpty()) {
                        card = card.add(amt);
                    }
                }
            }
        }

        // 6. Pharmacy Billings (Pharmacist) - ONLY DISPENSED/COMPLETED/PAID
        if (prescriptionRepository != null) {
            for (com.hms.Backend.pharmacist.model.Prescription p : prescriptionRepository.findAll()) {
                String st = p.getStatus() != null ? p.getStatus().toUpperCase() : "";
                boolean isPaid = st.equals("DISPENSED") || st.equals("FINISHED") || st.equals("COMPLETED") || st.equals("PAID");
                if (isPaid && p.getBilledAmount() != null && p.getBilledAmount().compareTo(java.math.BigDecimal.ZERO) > 0 && (p.getDeleted() == null || !p.getDeleted())) {
                    cash = cash.add(p.getBilledAmount());
                }
            }
        }
        
        Map<String, java.math.BigDecimal> result = new HashMap<>();
        result.put("cash", cash);
        result.put("card", card);
        return result;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getBloodStockByGroup() {
        String[] groups = {"A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"};
        Map<String, Integer> counts = new HashMap<>();
        for (String g : groups) {
            counts.put(g, 0);
        }

        for (BloodUnit unit : bloodUnitRepository.findAll()) {
            if (unit.getDeleted() != null && unit.getDeleted()) continue;
            String status = unit.getStatus();
            if (status != null && !status.equalsIgnoreCase("Discarded") 
                    && !status.equalsIgnoreCase("Issued") 
                    && !status.equalsIgnoreCase("Transferred") 
                    && unit.getBloodGroup() != null) {
                String group = unit.getBloodGroup().toUpperCase().trim();
                if (counts.containsKey(group)) {
                    int qty = unit.getQuantity() != null ? unit.getQuantity() : 1;
                    counts.put(group, counts.get(group) + qty);
                }
            }
        }

        List<Map<String, Object>> result = new ArrayList<>();
        for (String g : groups) {
            Map<String, Object> entry = new HashMap<>();
            entry.put("group", g);
            entry.put("count", counts.get(g));
            result.add(entry);
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<com.hms.Backend.admin.model.AuditLog> getRecentActivity(int limit) {
        int actualLimit = Math.min(limit, 20);
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(
            0, actualLimit, org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "timestamp")
        );
        return auditLogRepository.findAll(pageable).getContent();
    }

    @Transactional(readOnly = true)
    public AdminDashboardSummaryDto getDashboardSummary() {
        // A1. Total Admissions (Current month, fallback to total ever)
        long totalAdmissions = 0;
        try {
            long currentMonthAdmissions = 0;
            long totalEver = 0;
            if (inpatientRepository != null) {
                List<Inpatient> allInpatients = inpatientRepository.findAll();
                totalEver += allInpatients.size();
                for (Inpatient ip : allInpatients) {
                    if (isCurrentMonth(ip.getAdmissionDate()) || (ip.getCreatedAt() != null && isCurrentMonth(ip.getCreatedAt().toString()))) {
                        currentMonthAdmissions++;
                    }
                }
            }
            if (doctorInpatientRepository != null) {
                List<com.hms.Backend.doctor.model.DoctorInpatient> allDips = doctorInpatientRepository.findAll();
                totalEver += allDips.size();
                for (com.hms.Backend.doctor.model.DoctorInpatient dip : allDips) {
                    if (isCurrentMonth(dip.getAdmissionDate())) {
                        currentMonthAdmissions++;
                    }
                }
            }
            if (patientRegistrationRepository != null) {
                List<com.hms.Backend.receptionist.model.PatientRegistration> allRegs = patientRegistrationRepository.findAll();
                totalEver += allRegs.size();
                for (com.hms.Backend.receptionist.model.PatientRegistration reg : allRegs) {
                    if (reg.getCreatedAt() != null && isCurrentMonth(reg.getCreatedAt().toString())) {
                        currentMonthAdmissions++;
                    }
                }
            }
            totalAdmissions = currentMonthAdmissions > 0 ? currentMonthAdmissions : totalEver;
        } catch (Exception e) {
            totalAdmissions = (inpatientRepository != null ? inpatientRepository.count() : 0);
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
            if (unit.getDeleted() != null && unit.getDeleted()) continue;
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

        // 3. Admin Medicine Inventory critical/low stock & stock-outs
        List<AdminInventoryMedicine> allMedicines = adminInventoryMedicineRepository.findAll();
        List<AdminInventoryMedicine> lowStockMeds = allMedicines.stream()
                .filter(med -> {
                    int stock = med.getStockBatches() != null
                            ? med.getStockBatches().stream()
                                    .filter(b -> b.getQuantity() != null && b.getQuantity() > 0)
                                    .mapToInt(AdminInventoryMedicineStock::getQuantity)
                                    .sum()
                            : 0;
                    return stock < 100;
                })
                .sorted(Comparator.comparingInt(med -> {
                    return med.getStockBatches() != null
                            ? med.getStockBatches().stream()
                                    .filter(b -> b.getQuantity() != null && b.getQuantity() > 0)
                                    .mapToInt(AdminInventoryMedicineStock::getQuantity)
                                    .sum()
                            : 0;
                }))
                .limit(10)
                .collect(Collectors.toList());

        for (AdminInventoryMedicine med : lowStockMeds) {
            int stock = med.getStockBatches() != null
                    ? med.getStockBatches().stream()
                            .filter(b -> b.getQuantity() != null && b.getQuantity() > 0)
                            .mapToInt(AdminInventoryMedicineStock::getQuantity)
                            .sum()
                    : 0;
            boolean isCritical = stock == 0;
            String severity = isCritical ? "critical" : "warning";
            String prefix = isCritical ? "Medicine Stock-Out: " : "Medicine Low Stock: ";
            String title = prefix + med.getName();
            String skuStr = med.getSku() != null ? med.getSku() : ("MED-" + med.getId());
            String msg = isCritical
                    ? "Medicine " + med.getName() + " is completely out of stock in Medicine Inventory (SKU: " + skuStr + ")."
                    : "Medicine " + med.getName() + " is low on stock: " + stock + " units remaining in Medicine Inventory (SKU: " + skuStr + ").";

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
                    .source("MEDICINE")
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
        } catch (Exception ignored) {}
        try {
            java.time.LocalDateTime dateTime = java.time.LocalDateTime.parse(clean);
            return dateTime.getYear() == currentYear && dateTime.getMonthValue() == currentMonth;
        } catch (Exception ignored) {}
        try {
            java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
            java.time.LocalDate date = java.time.LocalDate.parse(clean, dtf);
            return date.getYear() == currentYear && date.getMonthValue() == currentMonth;
        } catch (Exception ignored) {}
        try {
            java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("MM/dd/yyyy");
            java.time.LocalDate date = java.time.LocalDate.parse(clean, dtf);
            return date.getYear() == currentYear && date.getMonthValue() == currentMonth;
        } catch (Exception ignored) {}
        return false;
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
