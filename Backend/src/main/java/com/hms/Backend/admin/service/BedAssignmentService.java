package com.hms.Backend.admin.service;

import com.hms.Backend.admin.model.*;
import com.hms.Backend.admin.repository.*;
import com.hms.Backend.admin.dto.NurseRoomAssignmentDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class BedAssignmentService {

    private final BedRepository bedRepository;
    private final AdminDutyScheduleUnitRepository unitRepository;
    private final NurseRoomAssignmentService nurseRoomAssignmentService;

    public BedAssignmentService(BedRepository bedRepository,
                                AdminDutyScheduleUnitRepository unitRepository,
                                NurseRoomAssignmentService nurseRoomAssignmentService) {
        this.bedRepository = bedRepository;
        this.unitRepository = unitRepository;
        this.nurseRoomAssignmentService = nurseRoomAssignmentService;
    }

    @Transactional
    public Bed assignPatientAndDoctor(Long bedId, String patientName, String doctorId, String doctorName) {
        Bed bed = bedRepository.findById(bedId)
                .orElseThrow(() -> new RuntimeException("Bed not found"));

        bed.setPatientName(patientName);
        bed.setDoctorId(doctorId);
        bed.setDoctorName(doctorName);
        bed.setStatus("Occupied");

        Bed savedBed = bedRepository.save(bed);

        // Auto-assign nurses based on Duty Schedule for the next 7 days
        autoAssignNursesToRoom(savedBed);

        return savedBed;
    }

    private void autoAssignNursesToRoom(Bed bed) {
        LocalDate today = LocalDate.now();
        LocalDate endDate = today.plusDays(7); // Assign for the next week

        // Find units matching the ward name
        List<AdminDutyScheduleUnit> units = unitRepository.findAll().stream()
                .filter(u -> u.getUnitName().equalsIgnoreCase(bed.getWardUnit()))
                .toList();

        for (AdminDutyScheduleUnit unit : units) {
            for (AdminDutyScheduleShift shift : unit.getShifts()) {
                for (AdminDutyShiftAssignment assignment : shift.getAssignments()) {
                    LocalDate dutyDate = assignment.getDutyDate();
                    if (dutyDate != null && !dutyDate.isBefore(today) && !dutyDate.isAfter(endDate)) {
                        // Check if already assigned
                        if (!nurseRoomAssignmentService.isRoomAlreadyAssigned(String.valueOf(bed.getBedNumber()), dutyDate)) {
                            NurseRoomAssignmentDto dto = new NurseRoomAssignmentDto();
                            dto.setNurseId(assignment.getStaffId());
                            dto.setRoomId(bed.getId());
                            dto.setRoomNumber(String.valueOf(bed.getBedNumber()));
                            dto.setWardUnit(bed.getWardUnit());
                            dto.setAssignmentDate(dutyDate);
                            dto.setShiftId(shift.getId());
                            dto.setShiftLabel(shift.getShiftLabel());
                            dto.setWorkType("General Care");
                            dto.setStatus("Active");
                            dto.setCreatedBy("System (Auto-Assign)");

                            try {
                                nurseRoomAssignmentService.createAssignment(dto);
                            } catch (Exception e) {
                                // Ignore duplicate assignments or errors for individual shifts
                                System.err.println("Error assigning nurse " + assignment.getStaffId() + ": " + e.getMessage());
                            }
                        }
                    }
                }
            }
        }
    }
}
