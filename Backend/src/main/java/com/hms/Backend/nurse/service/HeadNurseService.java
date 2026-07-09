package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.admin.model.Ward;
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

    public List<WardInchargeCandidateDto> getWardInchargeCandidates(String wardCode, LocalDate date, Long shiftId) {
        List<NurseRoomAssignment> assignments = nurseRoomAssignmentRepository.findActiveAssignmentsOnDate(date);
        List<WardInchargeCandidateDto> candidates = new ArrayList<>();

        for (NurseRoomAssignment a : assignments) {
            if (wardCode.equals(a.getWardUnit()) && shiftId.equals(a.getShiftId())) {
                WardInchargeCandidateDto dto = new WardInchargeCandidateDto();
                dto.setNurseId(a.getNurseId());
                dto.setCurrentWorkType(a.getWorkType());
                dto.setIncharge(AppConstants.WORK_TYPE_INCHARGE.equalsIgnoreCase(a.getWorkType()) || "Ward In-charge".equalsIgnoreCase(a.getWorkType()));
                
                nurseRepository.findByNurseId(a.getNurseId()).ifPresent(n -> {
                    // Only Staff Nurses can be incharge
                    String category = n.getNurseCategory() != null ? n.getNurseCategory() : n.getNurseType();
                    if ("STAFF_NURSE".equalsIgnoreCase(category)) {
                        dto.setName(n.getName());
                        candidates.add(dto);
                    }
                });
            }
        }
        return candidates;
    }

    @Transactional
    public void updateWardIncharge(WardInchargeUpdateRequest request) {
        LocalDate date = LocalDate.parse(request.getDate());
        List<NurseRoomAssignment> assignments = nurseRoomAssignmentRepository.findActiveAssignmentsOnDate(date);

        for (NurseRoomAssignment a : assignments) {
            if (request.getWardCode().equals(a.getWardUnit()) && request.getShiftId().equals(a.getShiftId())) {
                if (a.getNurseId().equals(request.getNurseId())) {
                    // Promote to In-charge
                    a.setWorkType(AppConstants.WORK_TYPE_INCHARGE);
                    nurseRoomAssignmentRepository.save(a);
                } else if (AppConstants.WORK_TYPE_INCHARGE.equalsIgnoreCase(a.getWorkType()) || "Ward In-charge".equalsIgnoreCase(a.getWorkType())) {
                    // Demote previous incharge
                    a.setWorkType(AppConstants.WORK_TYPE_GENERAL_CARE);
                    nurseRoomAssignmentRepository.save(a);
                }
            }
        }
    }
}
