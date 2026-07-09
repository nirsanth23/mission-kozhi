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

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    @Autowired
    private WardRepository wardRepository;

    @Autowired
    private AdminDutyShiftAssignmentRepository dutyShiftAssignmentRepository;

    public HeadNurseDashboardDto getDashboardStats(LocalDate date) {
        HeadNurseDashboardDto dto = new HeadNurseDashboardDto();
        
        List<Nurse> allNurses = nurseRepository.findAll();
        dto.setTotalNurses(allNurses.size());

        List<NurseRoomAssignment> assignmentsToday = nurseRoomAssignmentRepository.findActiveAssignmentsOnDate(date);
        
        long assignedNurses = assignmentsToday.stream()
            .map(NurseRoomAssignment::getNurseId)
            .distinct()
            .count();

        dto.setTodayAssignedNurses((int) assignedNurses);
        dto.setUnassignedNurses(dto.getTotalNurses() - dto.getTodayAssignedNurses());

        List<Ward> wards = wardRepository.findByClinicalAreaTypeIgnoreCase("INPATIENT_WARD");
        dto.setTotalWards(wards.size());

        List<HeadNurseDashboardDto.CoverageSummary> coverages = new ArrayList<>();
        int wardsWithoutIncharge = 0;

        for (Ward ward : wards) {
            HeadNurseDashboardDto.CoverageSummary cs = new HeadNurseDashboardDto.CoverageSummary();
            cs.setWardCode(ward.getWardCode());
            cs.setWardName(ward.getName());

            long count = assignmentsToday.stream()
                .filter(a -> ward.getWardCode().equals(a.getWardUnit()))
                .map(NurseRoomAssignment::getNurseId)
                .distinct()
                .count();

            cs.setAssignedNursesCount((int) count);

            Optional<NurseRoomAssignment> inchargeOpt = assignmentsToday.stream()
                .filter(a -> ward.getWardCode().equals(a.getWardUnit()))
                .filter(a -> AppConstants.WORK_TYPE_INCHARGE.equalsIgnoreCase(a.getWorkType()) || "Ward In-charge".equalsIgnoreCase(a.getWorkType()))
                .findFirst();

            if (inchargeOpt.isPresent()) {
                NurseRoomAssignment incharge = inchargeOpt.get();
                cs.setInchargeNurseId(incharge.getNurseId());
                cs.setHasIncharge(true);
                // Try to find name
                nurseRepository.findByNurseId(incharge.getNurseId())
                    .ifPresent(n -> cs.setInchargeNurseName(n.getName()));
            } else {
                cs.setHasIncharge(false);
                wardsWithoutIncharge++;
            }

            coverages.add(cs);
        }

        dto.setWardsWithoutIncharge(wardsWithoutIncharge);
        dto.setCoverage(coverages);
        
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
}
