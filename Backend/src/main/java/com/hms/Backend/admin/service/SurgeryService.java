package com.hms.Backend.admin.service;

import com.hms.Backend.admin.model.Surgery;
import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.SurgeryRepository;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.dto.OTDashboardStats;
import com.hms.Backend.admin.repository.DoctorRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import java.util.List;
import java.util.Optional;

@Service
public class SurgeryService {

    private final SurgeryRepository surgeryRepository;
    private final BedRepository bedRepository;
    private final DoctorRepository doctorRepository;

    @Autowired
    public SurgeryService(SurgeryRepository surgeryRepository, BedRepository bedRepository, DoctorRepository doctorRepository) {
        this.surgeryRepository = surgeryRepository;
        this.bedRepository = bedRepository;
        this.doctorRepository = doctorRepository;
    }

    public List<Surgery> getAllSurgeries() {
        return surgeryRepository.findAll();
    }

    public List<Surgery> getSurgeriesByDate(LocalDate date) {
        return surgeryRepository.findBySurgeryDate(date);
    }

    public Optional<Surgery> getSurgeryById(Long id) {
        return surgeryRepository.findById(id);
    }

    public Surgery createSurgery(Surgery surgery) {
        return surgeryRepository.save(surgery);
    }

    public Surgery updateSurgery(Long id, Surgery updatedSurgery) {
        return surgeryRepository.findById(id).map(surgery -> {
            surgery.setOtRoom(updatedSurgery.getOtRoom());
            surgery.setProcedureName(updatedSurgery.getProcedureName());
            surgery.setSurgeonName(updatedSurgery.getSurgeonName());
            surgery.setPatientName(updatedSurgery.getPatientName());
            surgery.setPatientId(updatedSurgery.getPatientId());
            surgery.setSurgeryDate(updatedSurgery.getSurgeryDate());
            surgery.setStartTime(updatedSurgery.getStartTime());
            surgery.setEndTime(updatedSurgery.getEndTime());
            surgery.setSurgeryType(updatedSurgery.getSurgeryType());
            surgery.setStatus(updatedSurgery.getStatus());
            surgery.setBloodRequirement(updatedSurgery.getBloodRequirement());
            surgery.setRemarks(updatedSurgery.getRemarks());
            return surgeryRepository.save(surgery);
        }).orElseThrow(() -> new RuntimeException("Surgery not found with id " + id));
    }

    public void deleteSurgery(Long id) {
        surgeryRepository.deleteById(id);
    }

    public OTDashboardStats getDashboardStats(LocalDate date) {
        OTDashboardStats stats = new OTDashboardStats();
        
        List<Surgery> todaySurgeries = surgeryRepository.findBySurgeryDate(date);
        List<Bed> allBeds = bedRepository.findAll();
        List<Bed> otBeds = allBeds.stream()
                .filter(b -> b.getWardUnit() != null && b.getWardUnit().toLowerCase().contains("operation"))
                .collect(Collectors.toList());
        long doctorCount = doctorRepository.count();

        int activeSurgeries = 0;
        int emergencySurgeries = 0;
        LocalTime now = LocalTime.now();

        for (Surgery s : todaySurgeries) {
            if ("In Progress".equalsIgnoreCase(s.getStatus()) || 
                (now.isAfter(s.getStartTime()) && now.isBefore(s.getEndTime()))) {
                activeSurgeries++;
                if ("emergency".equalsIgnoreCase(s.getSurgeryType())) {
                    emergencySurgeries++;
                }
            }
        }

        stats.setActiveSurgeries(activeSurgeries);
        stats.setEmergencySurgeries(emergencySurgeries);
        stats.setTotalOTRooms(otBeds.size());
        stats.setAvailableOTRooms((int) otBeds.stream().filter(b -> "Available".equalsIgnoreCase(b.getStatus())).count());
        stats.setPendingClearance((int) otBeds.stream().filter(b -> "Cleaning".equalsIgnoreCase(b.getStatus()) || "Maintenance".equalsIgnoreCase(b.getStatus())).count());
        stats.setSurgeonsOnDuty((int) doctorCount);
        stats.setStandbyDocs(Math.max(0, (int) Math.round(doctorCount * 0.4)));

        List<OTDashboardStats.OTRoomStatus> roomStatuses = new ArrayList<>();
        for (Bed bed : otBeds) {
            OTDashboardStats.OTRoomStatus rs = new OTDashboardStats.OTRoomStatus();
            String roomName = "OT " + String.format("%02d", bed.getBedNumber());
            rs.setRoomName(roomName);
            rs.setStatus(bed.getStatus());
            rs.setPatientName(bed.getPatientName());

            if ("Occupied".equalsIgnoreCase(bed.getStatus()) || "Critical".equalsIgnoreCase(bed.getStatus())) {
                // Find active surgery for this room
                Surgery activeSurg = todaySurgeries.stream()
                    .filter(s -> roomName.equalsIgnoreCase(s.getOtRoom()) && 
                        ("In Progress".equalsIgnoreCase(s.getStatus()) || 
                        (now.isAfter(s.getStartTime()) && now.isBefore(s.getEndTime()))))
                    .findFirst().orElse(null);

                if (activeSurg != null) {
                    rs.setProcedureName(activeSurg.getProcedureName());
                    rs.setSurgeonName(activeSurg.getSurgeonName());
                    rs.setBloodRequirement(activeSurg.getBloodRequirement());
                    rs.setEmergency("emergency".equalsIgnoreCase(activeSurg.getSurgeryType()));
                    if (rs.getPatientName() == null || rs.getPatientName().isEmpty()) {
                        rs.setPatientName(activeSurg.getPatientName());
                    }
                }
            } else if ("Cleaning".equalsIgnoreCase(bed.getStatus())) {
                rs.setCleaningProgress(65); // Just a mock value, could be calculated based on some timestamp
            }
            
            roomStatuses.add(rs);
        }
        stats.setRoomStatuses(roomStatuses);

        return stats;
    }
}
