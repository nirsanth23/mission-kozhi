package com.hms.Backend.admin.service;

import com.hms.Backend.admin.model.Surgery;
import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.SurgeryRepository;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.dto.OTDashboardStats;
import com.hms.Backend.admin.dto.OTAvailabilityDTO;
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
        validateOTAvailability(surgery, null);
        return surgeryRepository.save(surgery);
    }

    public Surgery updateSurgery(Long id, Surgery updatedSurgery) {
        validateOTAvailability(updatedSurgery, id);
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

    public List<OTAvailabilityDTO> getOTAvailability(LocalDate date, LocalTime startTime, LocalTime endTime) {
        if (startTime.isAfter(endTime)) {
            throw new IllegalArgumentException("Start time must be before end time");
        }

        List<Bed> allOTs = bedRepository.findAll().stream()
                .filter(b -> "OPERATION_THEATRE_ROOM".equals(b.getRoomCategory()))
                .collect(Collectors.toList());

        List<Surgery> daySurgeries = surgeryRepository.findBySurgeryDate(date).stream()
                .filter(s -> !"Cancelled".equalsIgnoreCase(s.getStatus()))
                .collect(Collectors.toList());

        List<OTAvailabilityDTO> result = new ArrayList<>();

        for (Bed ot : allOTs) {
            String otCanonicalName = "OT " + ot.getBedNumber();
            OTAvailabilityDTO dto = new OTAvailabilityDTO();
            dto.setBedId(ot.getId());
            dto.setRoomNumber(ot.getBedNumber());
            dto.setOtRoom(otCanonicalName);
            dto.setPhysicalStatus(ot.getStatus());

            if ("Maintenance".equalsIgnoreCase(ot.getStatus()) || "Unavailable".equalsIgnoreCase(ot.getStatus())) {
                dto.setAvailable(false);
                dto.setRemarks("OT is under maintenance or permanently unavailable.");
                result.add(dto);
                continue;
            }

            boolean isAvailable = true;
            String remarks = "Available";

            for (Surgery s : daySurgeries) {
                if (otCanonicalName.equalsIgnoreCase(s.getOtRoom())) {
                    if (s.getStartTime() != null && s.getEndTime() != null) {
                        if (s.getStartTime().isBefore(endTime) && s.getEndTime().isAfter(startTime)) {
                            isAvailable = false;
                            remarks = "Time overlap with existing booking: " + s.getStartTime() + " to " + s.getEndTime();
                            break;
                        }
                    }
                }
            }

            dto.setAvailable(isAvailable);
            dto.setRemarks(remarks);
            result.add(dto);
        }

        return result;
    }

    private void validateOTAvailability(Surgery surgery, Long excludeSurgeryId) {
        if (surgery.getSurgeryDate() == null || surgery.getStartTime() == null || surgery.getEndTime() == null) {
            return; 
        }
        
        List<Bed> allOTs = bedRepository.findAll().stream()
                .filter(b -> "OPERATION_THEATRE_ROOM".equals(b.getRoomCategory()))
                .collect(Collectors.toList());
                
        boolean otExists = allOTs.stream().anyMatch(b -> ("OT " + b.getBedNumber()).equalsIgnoreCase(surgery.getOtRoom()));
        if (!otExists) {
            throw new IllegalArgumentException("Validation Error: Invalid OT Room specified.");
        }

        List<Surgery> daySurgeries = surgeryRepository.findBySurgeryDate(surgery.getSurgeryDate()).stream()
                .filter(s -> !"Cancelled".equalsIgnoreCase(s.getStatus()))
                .filter(s -> excludeSurgeryId == null || !s.getId().equals(excludeSurgeryId))
                .collect(Collectors.toList());

        for (Surgery s : daySurgeries) {
            if (s.getOtRoom().equalsIgnoreCase(surgery.getOtRoom())) {
                if (s.getStartTime() != null && s.getEndTime() != null) {
                    if (s.getStartTime().isBefore(surgery.getEndTime()) && s.getEndTime().isAfter(surgery.getStartTime())) {
                        throw new IllegalArgumentException("Validation Error: OT is already booked for overlapping time slot (" + s.getStartTime() + " to " + s.getEndTime() + ").");
                    }
                }
            }
        }
    }

}