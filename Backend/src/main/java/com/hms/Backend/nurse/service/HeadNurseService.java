package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.AdminDutyScheduleShift;
import com.hms.Backend.admin.model.AdminDutyShiftAssignment;
import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.repository.AdminDutyShiftAssignmentRepository;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.admin.repository.NurseRoomAssignmentRepository;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.nurse.dto.HeadNurseDashboardDto;
import com.hms.Backend.nurse.dto.WardInchargeCandidateDto;
import com.hms.Backend.nurse.dto.WardInchargeUpdateRequest;
import com.hms.Backend.util.AppConstants;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class HeadNurseService {

    private static final java.time.ZoneId HOSPITAL_ZONE = java.time.ZoneId.of("Asia/Colombo");
    private static final java.time.format.DateTimeFormatter TIME_FORMATTER = new java.time.format.DateTimeFormatterBuilder()
            .parseCaseInsensitive()
            .appendPattern("[hh:mm a][h:mm a][hh:mma][h:mma][HH:mm:ss][H:mm:ss][HH:mm][H:mm]")
            .toFormatter(java.util.Locale.ENGLISH);

    LocalDate hospitalToday() {
        return LocalDate.now(HOSPITAL_ZONE);
    }

    java.time.LocalTime hospitalNowTime() {
        return java.time.LocalTime.now(HOSPITAL_ZONE);
    }

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    @Autowired
    private WardRepository wardRepository;

    @Autowired
    private AdminDutyShiftAssignmentRepository dutyShiftAssignmentRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.InpatientRepository inpatientRepository;

    @Autowired
    private com.hms.Backend.admin.repository.BedRepository bedRepository;

    @Autowired
    private com.hms.Backend.nurse.repository.NurseVitalsRepository nurseVitalsRepository;

    @Autowired
    private com.hms.Backend.admin.repository.AdminDutyScheduleShiftRepository shiftRepository;

    public AdminDutyScheduleShift resolveCurrentActiveShift(LocalDate selectedDate) {
        if (!hospitalToday().equals(selectedDate)) {
            return null; 
        }
        
        java.time.LocalTime now = hospitalNowTime();
        List<AdminDutyScheduleShift> allShifts = shiftRepository.findAll();
        List<AdminDutyScheduleShift> activeShifts = new java.util.ArrayList<>();
        for (AdminDutyScheduleShift shift : allShifts) {
            if (shift.getStartTime() == null || shift.getEndTime() == null) continue;
            try {
                java.time.LocalTime start = java.time.LocalTime.parse(shift.getStartTime().trim(), TIME_FORMATTER);
                java.time.LocalTime end = java.time.LocalTime.parse(shift.getEndTime().trim(), TIME_FORMATTER);
                
                if (start.isAfter(end)) {
                    if (now.equals(start) || now.isAfter(start) || now.equals(end) || now.isBefore(end)) {
                        activeShifts.add(shift);
                    }
                } else {
                    if ((now.equals(start) || now.isAfter(start)) && (now.equals(end) || now.isBefore(end))) {
                        activeShifts.add(shift);
                    }
                }
            } catch (Exception e) {
            }
        }
        
        if (activeShifts.isEmpty()) return null;
        if (activeShifts.size() == 1) return activeShifts.get(0);

        // Prefer the shift that actually has assignments today
        for (AdminDutyScheduleShift shift : activeShifts) {
            long count = dutyShiftAssignmentRepository.findByDateAndShift(selectedDate, shift.getId()).size();
            if (count > 0) {
                return shift;
            }
        }

        return activeShifts.get(0);
    }

    // Returns ALL currently clock-active shifts (for global Head Nurse view)
    public List<AdminDutyScheduleShift> resolveAllActiveShifts(LocalDate selectedDate) {
        if (!hospitalToday().equals(selectedDate)) return new ArrayList<>();
        java.time.LocalTime now = hospitalNowTime();
        List<AdminDutyScheduleShift> allShifts = shiftRepository.findAll();
        List<AdminDutyScheduleShift> active = new java.util.ArrayList<>();
        for (AdminDutyScheduleShift shift : allShifts) {
            if (shift.getStartTime() == null || shift.getEndTime() == null) continue;
            try {
                java.time.LocalTime start = java.time.LocalTime.parse(shift.getStartTime().trim(), TIME_FORMATTER);
                java.time.LocalTime end = java.time.LocalTime.parse(shift.getEndTime().trim(), TIME_FORMATTER);
                if (start.isAfter(end)) {
                    if (now.equals(start) || now.isAfter(start) || now.equals(end) || now.isBefore(end)) active.add(shift);
                } else {
                    if ((now.equals(start) || now.isAfter(start)) && (now.equals(end) || now.isBefore(end))) active.add(shift);
                }
            } catch (Exception e) {}
        }
        return active;
    }

    public HeadNurseDashboardDto getDashboardStats(LocalDate date, String nurseId) {
        HeadNurseDashboardDto dto = new HeadNurseDashboardDto();
        
        List<Nurse> allNurses = nurseRepository.findAll();
        dto.setTotalNurses(allNurses.size());

        AdminDutyScheduleShift activeShift = resolveCurrentActiveShift(date);
        
        // Check if Head Nurse has actual duty across ANY currently active shift
        List<AdminDutyScheduleShift> allActiveShifts = resolveAllActiveShifts(date);
        boolean hasActualDuty = false;
        String headNurseShiftLabel = "";
        if (!allActiveShifts.isEmpty()) {
            LocalDate monthStart = date.withDayOfMonth(1);
            LocalDate proxyDate = date.getDayOfMonth() <= 15 ? monthStart : monthStart.plusDays(1);
            List<AdminDutyShiftAssignment> dbAssignments = dutyShiftAssignmentRepository.findByStaffIdAndDutyDate(nurseId, proxyDate);
            for (AdminDutyShiftAssignment a : dbAssignments) {
                if (a.getShift() != null) {
                    for (AdminDutyScheduleShift s : allActiveShifts) {
                        if (s.getId().equals(a.getShift().getId())) {
                            hasActualDuty = true;
                            headNurseShiftLabel = s.getShiftLabel() != null ? s.getShiftLabel() : "";
                            break;
                        }
                    }
                }
                if (hasActualDuty) break;
            }
        }

        // Set shift label only if Head Nurse has actual duty; otherwise blank (no clock-time fallback)
        dto.setAssignedUnit("Global View");
        dto.setCurrentShiftLabel(hasActualDuty ? headNurseShiftLabel : "");


        String assignedUnit = "Global View";
        final String finalAssignedUnit = assignedUnit;

        // Collect assignments across ALL active shifts for today (global view)
        List<AdminDutyShiftAssignment> assignmentsToday = new ArrayList<>();
        for (AdminDutyScheduleShift s : allActiveShifts) {
            assignmentsToday.addAll(dutyShiftAssignmentRepository.findByDateAndShift(date, s.getId()));
        }

        // Count distinct nurses on duty hospital-wide
        long assignedNurses = assignmentsToday.stream()
            .map(AdminDutyShiftAssignment::getStaffId)
            .distinct()
            .count();

        dto.setTodayAssignedNurses((int) assignedNurses);
        dto.setUnassignedNurses(dto.getTotalNurses() - dto.getTodayAssignedNurses());

        List<Ward> wards = wardRepository.findByClinicalAreaTypeIgnoreCase("INPATIENT_WARD").stream()
            .filter(w -> "Active".equalsIgnoreCase(w.getStatus()))
            .collect(java.util.stream.Collectors.toList());
        dto.setTotalWards(wards.size());

        List<HeadNurseDashboardDto.CoverageSummary> coverages = new ArrayList<>();
        List<HeadNurseDashboardDto.OperationalIssueDetail> issues = new ArrayList<>();
        List<NurseRoomAssignment> nrasToday = nurseRoomAssignmentRepository.findActiveAssignmentsOnDate(date);

        for (Ward ward : wards) {
            HeadNurseDashboardDto.CoverageSummary cs = new HeadNurseDashboardDto.CoverageSummary();
            cs.setWardCode(ward.getWardCode());
            cs.setWardName(ward.getName());

            long count = assignmentsToday.stream()
                .filter(a -> a.getShift() != null && a.getShift().getUnit() != null && a.getShift().getUnit().getUnitName() != null && a.getShift().getUnit().getUnitName().startsWith(ward.getWardCode()))
                .map(AdminDutyShiftAssignment::getStaffId)
                .distinct()
                .count();

            cs.setAssignedNursesCount((int) count);

            if (count > 0) {
                coverages.add(cs);
            } else {
                HeadNurseDashboardDto.OperationalIssueDetail issue = new HeadNurseDashboardDto.OperationalIssueDetail();
                issue.setIssue(ward.getName() + " has NO staff assigned for the current shift");
                issue.setPriority("High");
                issues.add(issue);
            }
        }

        dto.setCoverage(coverages);
        
        // Populate Clinical Summary Fields using assignedUnit
        List<com.hms.Backend.receptionist.model.Inpatient> unitPatients;
        if ("Global View".equals(assignedUnit)) {
            unitPatients = inpatientRepository.findByStatusNot(AppConstants.STATUS_DISCHARGED);
        } else {
            unitPatients = inpatientRepository.findByWardAndStatusNot(assignedUnit, AppConstants.STATUS_DISCHARGED);
        }
        
        dto.setPatientsInUnitCount(unitPatients.size());
        
        List<com.hms.Backend.admin.model.Bed> unitBeds;
        if ("Global View".equals(assignedUnit)) {
            unitBeds = bedRepository.findAll();
        } else {
            unitBeds = bedRepository.findByWardUnit(assignedUnit);
        }
        
        // Filter for Inpatient and ICU beds only
        unitBeds = unitBeds.stream()
            .filter(b -> "Inpatient".equalsIgnoreCase(b.getRoomCategory()) || "ICU".equalsIgnoreCase(b.getRoomCategory()) || b.getRoomCategory() == null)
            .collect(java.util.stream.Collectors.toList());
        
        int totalBeds = unitBeds.size();
        int occupiedBeds = (int) unitBeds.stream().filter(b -> AppConstants.STATUS_OCCUPIED.equalsIgnoreCase(b.getStatus())).count();
        int availableBeds = (int) unitBeds.stream().filter(b -> AppConstants.STATUS_AVAILABLE.equalsIgnoreCase(b.getStatus())).count();
        int occupancyPercent = totalBeds > 0 ? (occupiedBeds * 100) / totalBeds : 0;
        
        dto.setUnitBedsTotal(totalBeds);
        dto.setUnitBedsOccupied(occupiedBeds);
        dto.setUnitBedsAvailable(availableBeds);
        dto.setBedOccupancyPercent(occupancyPercent);
        
        int awaitingBed = (int) unitPatients.stream().filter(p -> p.getRoom() == null || p.getRoom().isEmpty()).count();
        dto.setUnitAwaitingBedToday(awaitingBed);
        
        int admissionsToday = 0;
        for(com.hms.Backend.receptionist.model.Inpatient p : unitPatients) {
            if (p.getCreatedAt() != null && p.getCreatedAt().toLocalDate().equals(hospitalToday())) {
                admissionsToday++;
            }
        }
        dto.setUnitAdmissionsToday(admissionsToday);
        
        List<com.hms.Backend.receptionist.model.Inpatient> allDischarged = inpatientRepository.findAll().stream()
                .filter(p -> AppConstants.STATUS_DISCHARGED.equalsIgnoreCase(p.getStatus()))
                .filter(p -> p.getDischargeDate() != null && p.getDischargeDate().startsWith(hospitalToday().toString()))
                .filter(p -> "Global View".equals(finalAssignedUnit) || finalAssignedUnit.equals(p.getWard()))
                .collect(java.util.stream.Collectors.toList());
        
        dto.setUnitDischargesToday(allDischarged.size()); 
        dto.setUnitTransfersToday(0); // System doesn't currently track transfer date accurately today yet
        
        List<HeadNurseDashboardDto.CriticalPatientDetail> criticalPatients = new ArrayList<>();
        java.time.format.DateTimeFormatter timeFormatter = java.time.format.DateTimeFormatter.ofPattern("hh:mm a", java.util.Locale.ENGLISH);

        for(com.hms.Backend.receptionist.model.Inpatient p : unitPatients) {
            List<com.hms.Backend.nurse.model.NurseVitals> vitalsList = nurseVitalsRepository.findByPatientIdOrderByRecordedAtDesc(p.getPatientId());
            if (!vitalsList.isEmpty() && AppConstants.STATUS_CRITICAL.equalsIgnoreCase(vitalsList.get(0).getStatus())) {
                com.hms.Backend.nurse.model.NurseVitals vitals = vitalsList.get(0);
                HeadNurseDashboardDto.CriticalPatientDetail cp = new HeadNurseDashboardDto.CriticalPatientDetail();
                cp.setPatientName(p.getPatientName());
                cp.setPatientId(p.getPatientId());
                cp.setBed(p.getRoom() != null && !p.getRoom().isEmpty() ? p.getRoom() : "Not Assigned");
                cp.setWard(p.getWard());
                cp.setSeverityReason(vitals.getNotes() != null ? vitals.getNotes() : "Critical Vitals");
                cp.setLastVitalsTime(vitals.getRecordedAt() != null ? vitals.getRecordedAt().format(timeFormatter) : "N/A");
                criticalPatients.add(cp);
            }
        }
        
        dto.setCriticalPatients(criticalPatients);
        dto.setCriticalCasesCount(criticalPatients.size());
        
        if (awaitingBed > 0) {
            HeadNurseDashboardDto.OperationalIssueDetail i = new HeadNurseDashboardDto.OperationalIssueDetail();
            i.setIssue(awaitingBed + " admitted patients awaiting beds");
            i.setPriority("High");
            issues.add(i);
        }
        if (availableBeds == 0 && totalBeds > 0) {
            HeadNurseDashboardDto.OperationalIssueDetail i = new HeadNurseDashboardDto.OperationalIssueDetail();
            i.setIssue("Unit at 100% bed occupancy");
            i.setPriority("Medium");
            issues.add(i);
        }
        dto.setOperationalIssues(issues);
        dto.setPendingOperationalIssuesCount(issues.size());
        
        List<HeadNurseDashboardDto.UnitMovementDetail> movements = new ArrayList<>();
        List<com.hms.Backend.receptionist.model.Inpatient> todaysPatients = new ArrayList<>(unitPatients);
        todaysPatients.sort((p1, p2) -> p2.getCreatedAt().compareTo(p1.getCreatedAt()));
        for(com.hms.Backend.receptionist.model.Inpatient p : todaysPatients) {
            if (p.getCreatedAt() != null && p.getCreatedAt().toLocalDate().equals(hospitalToday())) {
                HeadNurseDashboardDto.UnitMovementDetail md = new HeadNurseDashboardDto.UnitMovementDetail();
                md.setPatientName(p.getPatientName());
                md.setAction(p.getRoom() == null || p.getRoom().isEmpty() ? "Awaiting Bed" : "Admitted");
                md.setTime(p.getCreatedAt().toLocalTime().format(timeFormatter));
                movements.add(md);
            }
        }
        
        allDischarged.sort((p1, p2) -> {
            String d1 = p1.getDischargeDate() != null ? p1.getDischargeDate() : "";
            String d2 = p2.getDischargeDate() != null ? p2.getDischargeDate() : "";
            return d2.compareTo(d1);
        });
        for(com.hms.Backend.receptionist.model.Inpatient p : allDischarged) {
            HeadNurseDashboardDto.UnitMovementDetail md = new HeadNurseDashboardDto.UnitMovementDetail();
            md.setPatientName(p.getPatientName());
            md.setAction("Discharged");
            
            String timeStr = "N/A";
            if (p.getDischargeDate() != null && p.getDischargeDate().length() > 10) {
                try {
                    java.time.LocalDateTime dt = java.time.LocalDateTime.parse(p.getDischargeDate(), java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
                    timeStr = dt.toLocalTime().format(timeFormatter);
                } catch (Exception e) {}
            }
            md.setTime(timeStr);
            movements.add(md);
        }
        
        // Sort combined movements by time (descending)
        movements.sort((m1, m2) -> {
            try {
                java.time.LocalTime t1 = java.time.LocalTime.parse(m1.getTime(), timeFormatter);
                java.time.LocalTime t2 = java.time.LocalTime.parse(m2.getTime(), timeFormatter);
                return t2.compareTo(t1);
            } catch (Exception e) { return 0; }
        });
        
        if (movements.size() > 5) {
            movements = movements.subList(0, 5);
        }
        
        dto.setUnitMovements(movements);

        return dto;
    }

    public List<java.util.Map<String, Object>> getAvailableShifts(String wardCode, LocalDate date) {
        List<AdminDutyScheduleShift> shifts = dutyShiftAssignmentRepository.findShiftsByWardAndDate(wardCode, date);
        List<java.util.Map<String, Object>> result = new ArrayList<>();
        for (AdminDutyScheduleShift shift : shifts) {
            java.util.Map<String, Object> map = new java.util.HashMap<>();
            map.put("id", shift.getId());
            map.put("label", shift.getShiftLabel());
            result.add(map);
        }
        return result;
    }


    public List<HeadNurseDashboardDto.StaffDetail> getStaffDetails() {
        return nurseRepository.findAll().stream().map(n -> {
            HeadNurseDashboardDto.StaffDetail dto = new HeadNurseDashboardDto.StaffDetail();
            dto.setNurseId(n.getNurseId());
            dto.setName(n.getName());
            dto.setCategory(n.getNurseCategory() != null ? n.getNurseCategory() : n.getNurseType());
            dto.setDepartment(n.getDepartmentName());
            dto.setStatus(n.getStatus() != null ? n.getStatus() : "Active");
            return dto;
        }).collect(java.util.stream.Collectors.toList());
    }

    public List<HeadNurseDashboardDto.OnDutyDetail> getOnDutyDetails(LocalDate date) {
        List<AdminDutyScheduleShift> allActiveShifts = resolveAllActiveShifts(date);
        List<HeadNurseDashboardDto.OnDutyDetail> details = new ArrayList<>();

        // Collect assignments across ALL active shifts (global Head Nurse view)
        List<AdminDutyShiftAssignment> assignments = new ArrayList<>();
        for (AdminDutyScheduleShift s : allActiveShifts) {
            assignments.addAll(dutyShiftAssignmentRepository.findByDateAndShift(date, s.getId()));
        }
        java.util.Set<String> seenStaff = new java.util.HashSet<>();
        
        for (AdminDutyShiftAssignment a : assignments) {
            if (seenStaff.contains(a.getStaffId())) continue;
            seenStaff.add(a.getStaffId());
            
            HeadNurseDashboardDto.OnDutyDetail dto = new HeadNurseDashboardDto.OnDutyDetail();
            dto.setNurseId(a.getStaffId());
            nurseRepository.findByNurseId(a.getStaffId()).ifPresent(n -> dto.setName(n.getName()));
            
            String wardName = a.getShift().getUnit().getUnitName();
            dto.setWardName(wardName);
            
            // extract ward code from unit name if possible or just rely on the name
            wardRepository.findAll().stream()
                .filter(w -> wardName.startsWith(w.getWardCode()))
                .findFirst()
                .ifPresent(w -> dto.setWardCode(w.getWardCode()));
            
            dto.setShiftId(a.getShift().getId());
            dto.setShiftLabel(a.getShift().getShiftLabel());
            
            // fetch work type from nurse room assignment if it exists
            List<NurseRoomAssignment> nras = nurseRoomAssignmentRepository.findByNurseIdOnDate(a.getStaffId(), date);
            String workType = "General Care";
            for (NurseRoomAssignment nra : nras) {
                if (a.getShift().getId().equals(nra.getShiftId())) {
                    workType = nra.getWorkType();
                    break;
                }
            }
            dto.setWorkType(workType);
            
            details.add(dto);
        }
        return details;
    }

    public List<HeadNurseDashboardDto.UnassignedDetail> getUnassignedDetails(LocalDate date) {
        AdminDutyScheduleShift activeShift = resolveCurrentActiveShift(date);
        List<HeadNurseDashboardDto.UnassignedDetail> details = new ArrayList<>();
        
        List<Nurse> allNurses = nurseRepository.findAll();
        
        if (activeShift == null) {
            return allNurses.stream()
                .map(n -> {
                    HeadNurseDashboardDto.UnassignedDetail dto = new HeadNurseDashboardDto.UnassignedDetail();
                    dto.setNurseId(n.getNurseId());
                    dto.setName(n.getName());
                    dto.setCategory(n.getNurseCategory() != null ? n.getNurseCategory() : n.getNurseType());
                    dto.setDepartment(n.getDepartmentName());
                    dto.setReason("No active shift");
                    return dto;
                }).collect(java.util.stream.Collectors.toList());
        }

        // Use ALL active shifts to correctly determine who is assigned (global Head Nurse view)
        List<AdminDutyScheduleShift> allActiveShiftsForUnassigned = resolveAllActiveShifts(date);
        List<AdminDutyShiftAssignment> allAssignedNow = new ArrayList<>();
        for (AdminDutyScheduleShift s : allActiveShiftsForUnassigned) {
            allAssignedNow.addAll(dutyShiftAssignmentRepository.findByDateAndShift(date, s.getId()));
        }
        java.util.Set<String> assignedNurseIds = allAssignedNow.stream().map(AdminDutyShiftAssignment::getStaffId).collect(java.util.stream.Collectors.toSet());
        
        return allNurses.stream()
            .filter(n -> !assignedNurseIds.contains(n.getNurseId()))
            .map(n -> {
                HeadNurseDashboardDto.UnassignedDetail dto = new HeadNurseDashboardDto.UnassignedDetail();
                dto.setNurseId(n.getNurseId());
                dto.setName(n.getName());
                dto.setCategory(n.getNurseCategory() != null ? n.getNurseCategory() : n.getNurseType());
                dto.setDepartment(n.getDepartmentName());
                
                // Let's see if they are assigned later today or finished earlier
                List<AdminDutyShiftAssignment> allAssignmentsToday = dutyShiftAssignmentRepository.findByDutyDate(date);
                boolean hasOtherShift = allAssignmentsToday.stream().anyMatch(a -> a.getStaffId().equals(n.getNurseId()));
                
                dto.setReason(hasOtherShift ? "Assigned different shift" : "Not scheduled today");
                return dto;
            }).collect(java.util.stream.Collectors.toList());
    }

    public java.util.Map<String, Object> getHospitalWideCoverageSummary() {
        java.util.Map<String, Object> result = new java.util.HashMap<>();

        // 1. Unassigned nurses (hospital-wide)
        List<Nurse> allNurses = nurseRepository.findAll();
        int totalNurses = allNurses.size();

        LocalDate today = hospitalToday();
        AdminDutyScheduleShift activeShift = resolveCurrentActiveShift(today);

        int unassignedNurses;
        if (activeShift == null) {
            unassignedNurses = totalNurses;
        } else {
            List<AdminDutyShiftAssignment> assignmentsToday =
                    dutyShiftAssignmentRepository.findByDateAndShift(today, activeShift.getId());
            java.util.Set<String> assignedIds = assignmentsToday.stream()
                    .map(AdminDutyShiftAssignment::getStaffId)
                    .collect(java.util.stream.Collectors.toSet());
            unassignedNurses = (int) allNurses.stream()
                    .filter(n -> !assignedIds.contains(n.getNurseId()))
                    .count();
        }

        // 2. Uncovered Wards (Active INPATIENT_WARD with 0 assigned staff for the current shift)
        int uncoveredWards = 0;
        if (activeShift != null) {
            List<Ward> activeInpatientWards = wardRepository.findByClinicalAreaTypeIgnoreCase("INPATIENT_WARD").stream()
                .filter(w -> "Active".equalsIgnoreCase(w.getStatus()))
                .collect(java.util.stream.Collectors.toList());
            
            List<AdminDutyShiftAssignment> assignmentsToday = dutyShiftAssignmentRepository.findByDateAndShift(today, activeShift.getId());

            for (Ward ward : activeInpatientWards) {
                long count = assignmentsToday.stream()
                    .filter(a -> a.getShift().getUnit().getUnitName().startsWith(ward.getWardCode()))
                    .map(AdminDutyShiftAssignment::getStaffId)
                    .distinct()
                    .count();
                
                if (count == 0) {
                    uncoveredWards++;
                }
            }
        }

        // 3. Critical cases count (hospital-wide vitals check)
        List<com.hms.Backend.receptionist.model.Inpatient> allPatients =
                inpatientRepository.findByStatusNot(com.hms.Backend.util.AppConstants.STATUS_DISCHARGED);
        int criticalCasesCount = 0;
        for (com.hms.Backend.receptionist.model.Inpatient p : allPatients) {
            List<com.hms.Backend.nurse.model.NurseVitals> vitalsList =
                    nurseVitalsRepository.findByPatientIdOrderByRecordedAtDesc(p.getPatientId());
            if (!vitalsList.isEmpty() &&
                    com.hms.Backend.util.AppConstants.STATUS_CRITICAL.equalsIgnoreCase(vitalsList.get(0).getStatus())) {
                criticalCasesCount++;
            }
        }

        result.put("unassignedNurses", unassignedNurses);
        result.put("uncoveredWards", uncoveredWards);
        result.put("criticalCasesCount", criticalCasesCount);
        return result;
    }
}











