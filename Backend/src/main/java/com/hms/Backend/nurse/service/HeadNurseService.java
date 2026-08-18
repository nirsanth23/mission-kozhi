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
    private static final java.time.format.DateTimeFormatter TIME_FORMATTER = java.time.format.DateTimeFormatter.ofPattern("hh:mm a", java.util.Locale.ENGLISH);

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

    public HeadNurseDashboardDto getDashboardStats(LocalDate date, String nurseId) {
        HeadNurseDashboardDto dto = new HeadNurseDashboardDto();
        
        List<Nurse> allNurses = nurseRepository.findAll();
        dto.setTotalNurses(allNurses.size());

        AdminDutyScheduleShift activeShift = resolveCurrentActiveShift(date);
        
        if (activeShift == null) {
            dto.setAssignedUnit("No active shift");
            dto.setCurrentShiftLabel("N/A");
            dto.setTodayAssignedNurses(0);
            dto.setUnassignedNurses(dto.getTotalNurses());
            dto.setTotalWards(wardRepository.findByClinicalAreaTypeIgnoreCase("INPATIENT_WARD").size());
            dto.setWardsWithoutIncharge(0);
            dto.setCoverage(new ArrayList<>());
            dto.setCriticalPatients(new ArrayList<>());
            dto.setOperationalIssues(new ArrayList<>());
            dto.setUnitMovements(new ArrayList<>());
            return dto;
        }

        // 1. Identify Head Nurse's Assigned Unit
        List<NurseRoomAssignment> myNras = nurseRoomAssignmentRepository.findByNurseIdOnDate(nurseId, date);
        String assignedUnit = "Global View";
        for (NurseRoomAssignment nra : myNras) {
            if (activeShift.getId().equals(nra.getShiftId())) {
                assignedUnit = nra.getWardUnit();
                break;
            }
        }
        
        dto.setAssignedUnit(assignedUnit);
        dto.setCurrentShiftLabel(activeShift.getShiftLabel());

        List<AdminDutyShiftAssignment> assignmentsToday = dutyShiftAssignmentRepository.findByDateAndShift(date, activeShift.getId());
        
        final String finalAssignedUnit = assignedUnit;
        
        // Scope On-Duty Nurses to assigned unit (unless Global View)
        long assignedNurses = assignmentsToday.stream()
            .filter(a -> "Global View".equals(finalAssignedUnit) || a.getShift().getUnit().getUnitName().startsWith(finalAssignedUnit))
            .map(AdminDutyShiftAssignment::getStaffId)
            .distinct()
            .count();

        dto.setTodayAssignedNurses((int) assignedNurses);
        dto.setUnassignedNurses(dto.getTotalNurses() - dto.getTodayAssignedNurses());

        List<Ward> wards = wardRepository.findByClinicalAreaTypeIgnoreCase("INPATIENT_WARD");
        dto.setTotalWards(wards.size());

        List<HeadNurseDashboardDto.CoverageSummary> coverages = new ArrayList<>();
        List<NurseRoomAssignment> nrasToday = nurseRoomAssignmentRepository.findActiveAssignmentsOnDate(date);

        for (Ward ward : wards) {
            HeadNurseDashboardDto.CoverageSummary cs = new HeadNurseDashboardDto.CoverageSummary();
            cs.setWardCode(ward.getWardCode());
            cs.setWardName(ward.getName());

            long count = assignmentsToday.stream()
                .filter(a -> a.getShift().getUnit().getUnitName().startsWith(ward.getWardCode()))
                .map(AdminDutyShiftAssignment::getStaffId)
                .distinct()
                .count();

            cs.setAssignedNursesCount((int) count);

            Optional<NurseRoomAssignment> inchargeOpt = nrasToday.stream()
                .filter(a -> ward.getWardCode().equals(a.getWardUnit()))
                .filter(a -> activeShift.getId().equals(a.getShiftId()))
                .filter(a -> AppConstants.WORK_TYPE_INCHARGE.equalsIgnoreCase(a.getWorkType()) || "Ward In-charge".equalsIgnoreCase(a.getWorkType()) || "In-charge".equalsIgnoreCase(a.getWorkType()))
                .findFirst();

            if (inchargeOpt.isPresent()) {
                NurseRoomAssignment incharge = inchargeOpt.get();
                cs.setInchargeNurseId(incharge.getNurseId());
                cs.setHasIncharge(true);
                nurseRepository.findByNurseId(incharge.getNurseId())
                    .ifPresent(n -> cs.setInchargeNurseName(n.getName()));
            } else {
                cs.setHasIncharge(false);
            }

            if (count > 0 || cs.isHasIncharge()) {
                coverages.add(cs);
            }
        }

        List<HeadNurseDashboardDto.WardWithoutInchargeDetail> withoutInchargeList = getWardsWithoutInchargeDetails(date);
        dto.setWardsWithoutIncharge(withoutInchargeList.size());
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
        dto.setUnitDischargesToday(0); // System doesn't currently track discharge date accurately today yet
        dto.setUnitTransfersToday(0); // Same for transfers
        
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
        
        List<HeadNurseDashboardDto.OperationalIssueDetail> issues = new ArrayList<>();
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
        if (!"Global View".equals(finalAssignedUnit)) {
            boolean hasIncharge = nrasToday.stream()
                .anyMatch(a -> finalAssignedUnit.equals(a.getWardUnit()) && activeShift.getId().equals(a.getShiftId()) && (AppConstants.WORK_TYPE_INCHARGE.equalsIgnoreCase(a.getWorkType()) || "Ward In-charge".equalsIgnoreCase(a.getWorkType()) || "In-charge".equalsIgnoreCase(a.getWorkType())));
            if (!hasIncharge) {
                HeadNurseDashboardDto.OperationalIssueDetail i = new HeadNurseDashboardDto.OperationalIssueDetail();
                i.setIssue("Ward without assigned In-charge");
                i.setPriority("High");
                issues.add(i);
            }
        }
        
        dto.setOperationalIssues(issues);
        dto.setPendingOperationalIssuesCount(issues.size());
        
        List<HeadNurseDashboardDto.UnitMovementDetail> movements = new ArrayList<>();
        List<com.hms.Backend.receptionist.model.Inpatient> todaysPatients = new ArrayList<>(unitPatients);
        todaysPatients.sort((p1, p2) -> p2.getCreatedAt().compareTo(p1.getCreatedAt()));
        for(com.hms.Backend.receptionist.model.Inpatient p : todaysPatients) {
            if (movements.size() >= 5) break;
            if (p.getCreatedAt() != null && p.getCreatedAt().toLocalDate().equals(hospitalToday())) {
                HeadNurseDashboardDto.UnitMovementDetail md = new HeadNurseDashboardDto.UnitMovementDetail();
                md.setPatientName(p.getPatientName());
                md.setAction("Admitted");
                md.setTime(p.getCreatedAt().toLocalTime().format(timeFormatter));
                movements.add(md);
            }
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

    public List<WardInchargeCandidateDto> getWardInchargeCandidates(String wardCode, LocalDate date, Long shiftId) {
        List<AdminDutyShiftAssignment> dutyAssignments = dutyShiftAssignmentRepository.findCandidatesForWardAndShift(date, shiftId, wardCode);
        List<WardInchargeCandidateDto> candidates = new ArrayList<>();

        for (AdminDutyShiftAssignment a : dutyAssignments) {
            WardInchargeCandidateDto dto = new WardInchargeCandidateDto();
            dto.setNurseId(a.getStaffId());
            
            // Check NurseRoomAssignment for workType
            List<NurseRoomAssignment> nras = nurseRoomAssignmentRepository.findByNurseIdOnDate(a.getStaffId(), date);
            NurseRoomAssignment currentNra = null;
            for (NurseRoomAssignment nra : nras) {
                if (wardCode.equals(nra.getWardUnit()) || (nra.getWardUnit() != null && nra.getWardUnit().startsWith(wardCode))) {
                    if (shiftId.equals(nra.getShiftId())) {
                        currentNra = nra;
                        break;
                    }
                }
            }

            if (currentNra != null && currentNra.getWorkType() != null) {
                dto.setCurrentWorkType(currentNra.getWorkType());
                dto.setIncharge(AppConstants.WORK_TYPE_INCHARGE.equalsIgnoreCase(currentNra.getWorkType()) || "Ward In-charge".equalsIgnoreCase(currentNra.getWorkType()) || "In-charge".equalsIgnoreCase(currentNra.getWorkType()));
            } else {
                dto.setCurrentWorkType("General Care");
                dto.setIncharge(false);
            }
            
            nurseRepository.findByNurseId(a.getStaffId()).ifPresent(n -> {
                String category = n.getNurseCategory() != null ? n.getNurseCategory() : n.getNurseType();
                if ("STAFF_NURSE".equalsIgnoreCase(category)) {
                    dto.setName(n.getName());
                    candidates.add(dto);
                }
            });
        }
        return candidates;
    }

    @Transactional
    public void updateWardIncharge(WardInchargeUpdateRequest request) {
        LocalDate date = LocalDate.parse(request.getDate());
        LocalDate today = hospitalToday();

        if (date.isBefore(today)) {
            throw new RuntimeException("Cannot modify past shift assignments.");
        }

        if (date.isEqual(today)) {
            java.util.Optional<AdminDutyScheduleShift> shiftOpt = dutyShiftAssignmentRepository.findShiftsByWardAndDate(request.getWardCode(), date)
                .stream().filter(s -> s.getId().equals(request.getShiftId())).findFirst();
            if (shiftOpt.isPresent() && shiftOpt.get().getEndTime() != null && !shiftOpt.get().getEndTime().trim().isEmpty()) {
                java.time.LocalTime start = null;
                java.time.LocalTime end = null;
                try {
                    start = java.time.LocalTime.parse(shiftOpt.get().getStartTime().trim(), TIME_FORMATTER);
                    end = java.time.LocalTime.parse(shiftOpt.get().getEndTime().trim(), TIME_FORMATTER);
                } catch (Exception e) {
                    // Fallback safely if parse error
                }

                if (start != null && end != null) {
                    java.time.LocalTime now = hospitalNowTime();
                    if (start.isAfter(end)) {
                        // overnight shift starting today and ending tomorrow
                        // cannot be past today
                    } else {
                        if (now.isAfter(end)) {
                            throw new RuntimeException("Cannot modify past shift assignments.");
                        }
                    }
                }
            }
        }
        
        // 1. Demote any existing in-charge for this ward and shift
        List<AdminDutyShiftAssignment> dutyAssignments = dutyShiftAssignmentRepository.findCandidatesForWardAndShift(date, request.getShiftId(), request.getWardCode());
        for (AdminDutyShiftAssignment a : dutyAssignments) {
            if (!a.getStaffId().equals(request.getNurseId())) {
                List<NurseRoomAssignment> nras = nurseRoomAssignmentRepository.findByNurseIdOnDate(a.getStaffId(), date);
                for (NurseRoomAssignment nra : nras) {
                    if (request.getWardCode().equals(nra.getWardUnit()) || (nra.getWardUnit() != null && nra.getWardUnit().startsWith(request.getWardCode()))) {
                        if (request.getShiftId().equals(nra.getShiftId())) {
                            if (AppConstants.WORK_TYPE_INCHARGE.equalsIgnoreCase(nra.getWorkType()) || "Ward In-charge".equalsIgnoreCase(nra.getWorkType()) || "In-charge".equalsIgnoreCase(nra.getWorkType())) {
                                nra.setWorkType(AppConstants.WORK_TYPE_GENERAL_CARE);
                                nurseRoomAssignmentRepository.save(nra);
                            }
                        }
                    }
                }
            }
        }

        // 2. Promote the selected nurse
        List<NurseRoomAssignment> selectedNras = nurseRoomAssignmentRepository.findByNurseIdOnDate(request.getNurseId(), date);
        NurseRoomAssignment targetNra = null;
        for (NurseRoomAssignment nra : selectedNras) {
            if (request.getWardCode().equals(nra.getWardUnit()) || (nra.getWardUnit() != null && nra.getWardUnit().startsWith(request.getWardCode()))) {
                if (request.getShiftId().equals(nra.getShiftId())) {
                    targetNra = nra;
                    break;
                }
            }
        }
        
        if (targetNra != null) {
            targetNra.setWorkType("In-charge");
            nurseRoomAssignmentRepository.save(targetNra);
        } else {
            // If they are in Duty Schedule but no NurseRoomAssignment exists, create it
            NurseRoomAssignment newNra = new NurseRoomAssignment();
            newNra.setNurseId(request.getNurseId());
            newNra.setWardUnit(request.getWardCode());
            newNra.setRoomId(1L); // Default fallback
            newNra.setRoomNumber("General");
            newNra.setStartDate(date);
            newNra.setAssignmentDate(date);
            newNra.setShiftId(request.getShiftId());
            newNra.setWorkType("In-charge");
            newNra.setStatus("Active");
            nurseRoomAssignmentRepository.save(newNra);
        }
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
        AdminDutyScheduleShift activeShift = resolveCurrentActiveShift(date);
        List<HeadNurseDashboardDto.OnDutyDetail> details = new ArrayList<>();
        
        if (activeShift == null) {
            return details;
        }

        List<AdminDutyShiftAssignment> assignments = dutyShiftAssignmentRepository.findByDateAndShift(date, activeShift.getId());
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
            
            dto.setShiftId(activeShift.getId());
            dto.setShiftLabel(activeShift.getShiftLabel());
            
            // fetch work type from nurse room assignment if it exists
            List<NurseRoomAssignment> nras = nurseRoomAssignmentRepository.findByNurseIdOnDate(a.getStaffId(), date);
            String workType = "General Care";
            for (NurseRoomAssignment nra : nras) {
                if (activeShift.getId().equals(nra.getShiftId())) {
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

        List<AdminDutyShiftAssignment> assignments = dutyShiftAssignmentRepository.findByDateAndShift(date, activeShift.getId());
        java.util.Set<String> assignedNurseIds = assignments.stream().map(AdminDutyShiftAssignment::getStaffId).collect(java.util.stream.Collectors.toSet());
        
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

    public List<HeadNurseDashboardDto.WardWithoutInchargeDetail> getWardsWithoutInchargeDetails(LocalDate date) {
        List<HeadNurseDashboardDto.WardWithoutInchargeDetail> details = new ArrayList<>();
        
        AdminDutyScheduleShift activeShift = resolveCurrentActiveShift(date);
        if (activeShift == null) {
            return details; // as per requirements: wardsWithoutIncharge = 0 when no active shift
        }
        
        List<Ward> wards = wardRepository.findByClinicalAreaTypeIgnoreCase("INPATIENT_WARD");
        
        for (Ward ward : wards) {
            List<AdminDutyShiftAssignment> dutyAssignments = dutyShiftAssignmentRepository.findCandidatesForWardAndShift(date, activeShift.getId(), ward.getWardCode());
            if (!dutyAssignments.isEmpty()) {
                boolean hasIncharge = false;
                for (AdminDutyShiftAssignment da : dutyAssignments) {
                    List<NurseRoomAssignment> nras = nurseRoomAssignmentRepository.findByNurseIdOnDate(da.getStaffId(), date);
                    for (NurseRoomAssignment nra : nras) {
                        if (ward.getWardCode().equals(nra.getWardUnit()) && activeShift.getId().equals(nra.getShiftId())) {
                            if (AppConstants.WORK_TYPE_INCHARGE.equalsIgnoreCase(nra.getWorkType()) || "Ward In-charge".equalsIgnoreCase(nra.getWorkType()) || "In-charge".equalsIgnoreCase(nra.getWorkType())) {
                                hasIncharge = true;
                                break;
                            }
                        }
                    }
                    if (hasIncharge) break;
                }
                if (!hasIncharge) {
                    HeadNurseDashboardDto.WardWithoutInchargeDetail dto = new HeadNurseDashboardDto.WardWithoutInchargeDetail();
                    dto.setWardCode(ward.getWardCode());
                    dto.setWardName(ward.getName());
                    dto.setDate(date.toString());
                    dto.setShiftId(activeShift.getId());
                    dto.setShiftLabel(activeShift.getShiftLabel());
                    dto.setAssignedStaffCount(dutyAssignments.size());
                    dto.setNeedsIncharge(true);
                    details.add(dto);
                }
            }
        }
        return details;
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

        // 2. Wards without incharge (reuse existing method)
        int wardsWithoutIncharge = getWardsWithoutInchargeDetails(today).size();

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
        result.put("wardsWithoutIncharge", wardsWithoutIncharge);
        result.put("criticalCasesCount", criticalCasesCount);
        return result;
    }
}
