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
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import java.util.Optional;

@Service
public class SurgeryService {

    private final SurgeryRepository surgeryRepository;
    private final BedRepository bedRepository;
    private final DoctorRepository doctorRepository;

    @Autowired(required = false)
    @org.springframework.context.annotation.Lazy
    private com.hms.Backend.doctor.repository.InpatientHistoryRepository historyRepository;

    @Autowired(required = false)
    @org.springframework.context.annotation.Lazy
    private com.hms.Backend.receptionist.service.InpatientBillingService inpatientBillingService;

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

    public List<Surgery> getSurgeriesByDoctorId(String doctorId) {
        return surgeryRepository.findByDoctorIdOrderBySurgeryDateDesc(doctorId);
    }

    public List<Surgery> getSurgeriesByPatientId(String patientId) {
        return surgeryRepository.findByPatientIdOrderBySurgeryDateDesc(patientId);
    }
    
    public List<Surgery> searchSurgeries(String query) {
        if (query == null || query.isBlank()) {
            return surgeryRepository.findAll();
        }
        return surgeryRepository.findByPatientIdContainingIgnoreCaseOrPatientNameContainingIgnoreCase(query.trim(), query.trim());
    }

    public Optional<Surgery> getSurgeryById(Long id) {
        return surgeryRepository.findById(id);
    }

    public Surgery createSurgery(Surgery surgery) {
        // Prevent scheduling if patient already has an active surgery
        List<Surgery> existing = surgeryRepository.findByPatientIdOrderBySurgeryDateDesc(surgery.getPatientId());
        boolean hasActive = existing.stream().anyMatch(s -> 
            "Scheduled".equalsIgnoreCase(s.getStatus()) || "In Progress".equalsIgnoreCase(s.getStatus())
        );
        if (hasActive) {
            throw new IllegalArgumentException("Patient already has an active or pending surgery scheduled.");
        }

        validateOTAvailability(surgery, null);
        return surgeryRepository.save(surgery);
    }

    public Surgery updateSurgery(Long id, Surgery updatedSurgery) {
        validateOTAvailability(updatedSurgery, id);
        return surgeryRepository.findById(id).map(surgery -> {
            surgery.setPatientId(updatedSurgery.getPatientId());
            surgery.setPatientName(updatedSurgery.getPatientName());
            surgery.setDoctorId(updatedSurgery.getDoctorId());
            surgery.setDoctorName(updatedSurgery.getDoctorName());
            surgery.setProcedureName(updatedSurgery.getProcedureName());
            surgery.setCasePriority(updatedSurgery.getCasePriority());
            surgery.setSurgeryDate(updatedSurgery.getSurgeryDate());
            surgery.setStartTime(updatedSurgery.getStartTime());
            surgery.setEndTime(updatedSurgery.getEndTime());
            surgery.setPrimaryDiagnosis(updatedSurgery.getPrimaryDiagnosis());
            surgery.setPreOpInstructions(updatedSurgery.getPreOpInstructions());
            surgery.setOtRoom(updatedSurgery.getOtRoom());
            surgery.setStatus(updatedSurgery.getStatus());
            return surgeryRepository.save(surgery);
        }).orElseThrow(() -> new RuntimeException("Surgery not found with id " + id));
    }

    public void deleteSurgery(Long id) {
        surgeryRepository.deleteById(id);
    }

    public Surgery startSurgery(Long id) {
        return surgeryRepository.findById(id).map(surgery -> {
            surgery.setStatus("In Progress");
            surgery.setActualStartTime(LocalDateTime.now());
            Surgery saved = surgeryRepository.save(surgery);

            if (historyRepository != null && surgery.getPatientId() != null) {
                try {
                    com.hms.Backend.doctor.model.InpatientHistory history = new com.hms.Backend.doctor.model.InpatientHistory();
                    history.setPatientId(surgery.getPatientId());
                    history.setPatientName(surgery.getPatientName());
                    history.setActionType("SURGERY_STARTED");
                    history.setDescription("Surgery started in " + (surgery.getOtRoom() != null ? surgery.getOtRoom() : "Operation Theater") + " - " + surgery.getProcedureName());
                    history.setAdmitDoctorId(surgery.getDoctorId());
                    history.setAdmitDoctorName(surgery.getDoctorName());
                    historyRepository.save(history);
                } catch (Exception e) {
                    System.err.println("Error saving surgery start history: " + e.getMessage());
                }
            }

            if (inpatientBillingService != null && surgery.getPatientId() != null) {
                try {
                    inpatientBillingService.syncNurseServicesToBilling(surgery.getPatientId());
                } catch (Exception ignored) {}
            }

            return saved;
        }).orElseThrow(() -> new RuntimeException("Surgery not found with id " + id));
    }

    public Surgery endSurgery(Long id, String notes) {
        return surgeryRepository.findById(id).map(surgery -> {
            surgery.setStatus("Completed");
            surgery.setObservationNotes(notes);
            surgery.setActualEndTime(LocalDateTime.now());
            if (surgery.getActualStartTime() != null) {
                long totalSeconds = ChronoUnit.SECONDS.between(surgery.getActualStartTime(), surgery.getActualEndTime());
                long hours = totalSeconds / 3600;
                long minutes = (totalSeconds % 3600) / 60;
                long seconds = totalSeconds % 60;
                String formattedDuration;
                if (hours > 0) {
                    formattedDuration = String.format("%02d:%02d:%02d", hours, minutes, seconds);
                } else {
                    formattedDuration = String.format("%02d:%02d:%02d", 0, minutes, seconds);
                }
                surgery.setTotalDuration(formattedDuration);
            }
            Surgery saved = surgeryRepository.save(surgery);

            if (historyRepository != null && surgery.getPatientId() != null) {
                try {
                    com.hms.Backend.doctor.model.InpatientHistory history = new com.hms.Backend.doctor.model.InpatientHistory();
                    history.setPatientId(surgery.getPatientId());
                    history.setPatientName(surgery.getPatientName());
                    history.setActionType("SURGERY_COMPLETED");
                    history.setDescription("Surgery completed in " + (surgery.getOtRoom() != null ? surgery.getOtRoom() : "Operation Theater") + " - " + surgery.getProcedureName());
                    history.setAdmitDoctorId(surgery.getDoctorId());
                    history.setAdmitDoctorName(surgery.getDoctorName());
                    historyRepository.save(history);
                } catch (Exception e) {
                    System.err.println("Error saving surgery end history: " + e.getMessage());
                }
            }

            if (inpatientBillingService != null && surgery.getPatientId() != null) {
                try {
                    inpatientBillingService.syncNurseServicesToBilling(surgery.getPatientId());
                } catch (Exception ignored) {}
            }

            return saved;
        }).orElseThrow(() -> new RuntimeException("Surgery not found with id " + id));
    }

    public OTDashboardStats getDashboardStats(LocalDate date) {
        OTDashboardStats stats = new OTDashboardStats();
        
        List<Surgery> todaySurgeries = surgeryRepository.findBySurgeryDate(date);
        List<Bed> allBeds = bedRepository.findAll();
        List<Bed> otBeds = allBeds.stream()
                .filter(b -> b.getDepartmentCategory() != null && b.getDepartmentCategory().equalsIgnoreCase("Surgical & Theatre Services"))
                .collect(Collectors.toList());
        long doctorCount = doctorRepository.count();

        int activeSurgeries = 0;
        int emergencySurgeries = 0;
        LocalTime now = LocalTime.now();

        for (Surgery s : todaySurgeries) {
            if ("In Progress".equalsIgnoreCase(s.getStatus()) || 
                (now.isAfter(s.getStartTime()) && now.isBefore(s.getEndTime()))) {
                activeSurgeries++;
                if ("Emergency".equalsIgnoreCase(s.getCasePriority())) {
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
            String roomName = "OT Room " + bed.getBedNumber();
            rs.setRoomName(roomName);
            rs.setStatus(bed.getStatus());
            rs.setPatientName(bed.getPatientName());

            if ("Occupied".equalsIgnoreCase(bed.getStatus()) || "Critical".equalsIgnoreCase(bed.getStatus())) {
                Surgery activeSurg = todaySurgeries.stream()
                    .filter(s -> roomName.equalsIgnoreCase(s.getOtRoom()) && 
                        ("In Progress".equalsIgnoreCase(s.getStatus()) || 
                        (now.isAfter(s.getStartTime()) && now.isBefore(s.getEndTime()))))
                    .findFirst().orElse(null);

                if (activeSurg != null) {
                    rs.setProcedureName(activeSurg.getProcedureName());
                    rs.setSurgeonName(activeSurg.getDoctorName());
                    rs.setBloodRequirement(null);
                    rs.setEmergency("Emergency".equalsIgnoreCase(activeSurg.getCasePriority()));
                    if (rs.getPatientName() == null || rs.getPatientName().isEmpty()) {
                        rs.setPatientName(activeSurg.getPatientName());
                    }
                }
            } else if ("Cleaning".equalsIgnoreCase(bed.getStatus())) {
                rs.setCleaningProgress(65);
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
                .filter(b -> "Surgical & Theatre Services".equalsIgnoreCase(b.getDepartmentCategory()))
                .collect(Collectors.toList());

        List<Surgery> daySurgeries = surgeryRepository.findBySurgeryDate(date).stream()
                .filter(s -> !"Cancelled".equalsIgnoreCase(s.getStatus()))
                .collect(Collectors.toList());

        List<OTAvailabilityDTO> result = new ArrayList<>();

        for (Bed ot : allOTs) {
            String otCanonicalName = "OT Room " + ot.getBedNumber();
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
                .filter(b -> "Surgical & Theatre Services".equalsIgnoreCase(b.getDepartmentCategory()))
                .collect(Collectors.toList());
                
        if (allOTs != null && !allOTs.isEmpty()) {
            boolean otExists = allOTs.stream().anyMatch(b -> 
                ("OT Room " + b.getBedNumber()).equalsIgnoreCase(surgery.getOtRoom()) ||
                ("OT " + b.getBedNumber()).equalsIgnoreCase(surgery.getOtRoom()) ||
                surgery.getOtRoom().equalsIgnoreCase(String.valueOf(b.getBedNumber()))
            );
            if (!otExists) {
                // allow provided room name
            }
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