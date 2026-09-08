package com.hms.Backend.nurse.service;

import com.hms.Backend.nurse.dto.NursePatientResponseDto;
import com.hms.Backend.nurse.model.NurseVitals;
import com.hms.Backend.nurse.repository.NurseVitalsRepository;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import com.hms.Backend.util.AppConstants;

@Service
public class NursePatientService {
    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;
    @Autowired
    private com.hms.Backend.admin.repository.BedRepository bedRepository;
    @Autowired
    private InpatientRepository inpatientRepository;
    @Autowired
    private com.hms.Backend.admin.repository.NurseRepository nurseRepository;

    @Autowired
    private NurseVitalsRepository nurseVitalsRepository;

    @Autowired
    private com.hms.Backend.doctor.repository.DoctorInpatientRepository doctorInpatientRepository;

    @Autowired
    private com.hms.Backend.login.util.JwtUtil jwtUtil;

    private List<NursePatientResponseDto> mapDoctorInpatientsToDtoList(List<com.hms.Backend.doctor.model.DoctorInpatient> inpatients) {
        // Deduplicate inpatients by patientId, favoring the record with a bed assigned
        java.util.Map<String, com.hms.Backend.doctor.model.DoctorInpatient> uniqueMap = new java.util.LinkedHashMap<>();
        for (com.hms.Backend.doctor.model.DoctorInpatient ip : inpatients) {
            String pId = ip.getPatientId();
            if (pId == null || pId.trim().isEmpty()) continue;
            com.hms.Backend.doctor.model.DoctorInpatient existing = uniqueMap.get(pId);
            if (existing == null) {
                uniqueMap.put(pId, ip);
            } else {
                boolean existingHasBed = existing.getBed() != null && !existing.getBed().trim().isEmpty() && !existing.getBed().equals("-");
                boolean newHasBed = ip.getBed() != null && !ip.getBed().trim().isEmpty() && !ip.getBed().equals("-");
                if (!existingHasBed && newHasBed) {
                    uniqueMap.put(pId, ip);
                }
            }
        }
        return uniqueMap.values().stream().map(inpatient -> {
            NursePatientResponseDto dto = new NursePatientResponseDto();
            dto.setId(inpatient.getId() != null ? String.valueOf(inpatient.getId()) : "");
            dto.setPatientId(inpatient.getPatientId() != null ? inpatient.getPatientId() : "");
            dto.setPatientName(inpatient.getPatientName());
            dto.setDiagnosis(inpatient.getDiagnosis());
            dto.setRoom(inpatient.getWard());
            dto.setBed(inpatient.getBed());
            dto.setStatus(inpatient.getStatus());
            
            // Get last vitals time from NurseVitals
            List<NurseVitals> vitalsList = nurseVitalsRepository.findByPatientIdOrderByRecordedAtDesc(inpatient.getPatientId());
            if (!vitalsList.isEmpty()) {
                NurseVitals vitals = vitalsList.get(0);
                if (vitals.getStatus() != null && !vitals.getStatus().isEmpty()) {
                    dto.setStatus(vitals.getStatus());
                }
                dto.setLastVitalsTime(vitals.getRecordedAt() != null ? vitals.getRecordedAt().toString() : null);
            }

            // Fill age/gender from PatientRegistration if missing in Inpatient
            if (dto.getAge() == null || dto.getGender() == null) {
                Optional<PatientRegistration> regOpt = patientRegistrationRepository.findByPatientId(inpatient.getPatientId());
                if (regOpt.isPresent()) {
                    PatientRegistration reg = regOpt.get();
                    dto.setAge(String.valueOf(reg.getAge()));
                    dto.setGender(reg.getGender());
                }
            }

            return dto;
        }).collect(Collectors.toList());
    }

    @Autowired
    private com.hms.Backend.admin.repository.NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    @Autowired
    private com.hms.Backend.receptionist.service.PatientCleanupService patientCleanupService;

    @Autowired
    private NurseContextService nurseContextService;

    public List<NursePatientResponseDto> getPatientsForNurse(String nurseId) {
        // Run cleanup before fetching to ensure data integrity
        patientCleanupService.autoDischargeExpiredAdmissions();
        
        if (nurseId == null || nurseId.isEmpty()) {
            return java.util.Collections.emptyList();
        } 
        
        String nurseType = "";
        if (!AppConstants.STAFF_TYPE_ADMIN.equalsIgnoreCase(nurseId)) {
            com.hms.Backend.admin.model.Nurse nurseObj = nurseRepository.findByNurseId(nurseId).orElse(null);
            if (nurseObj != null && nurseObj.getNurseType() != null) {
                nurseType = nurseObj.getNurseType();
            }
        }

        if ("DRESSING_NURSE".equalsIgnoreCase(nurseType)) {
            return getDressingPatientsForNurse(nurseId);
        } else if ("OPD_NURSE".equalsIgnoreCase(nurseType) || "TRIAGE_NURSE".equalsIgnoreCase(nurseType) || "OUTPATIENT_NURSE".equalsIgnoreCase(nurseType) || "CONSULTATION_NURSE".equalsIgnoreCase(nurseType)) {
            return getOutpatientsForNurse(nurseId);
        }
        
        List<com.hms.Backend.doctor.model.DoctorInpatient> inpatients;
        
        if (AppConstants.STAFF_TYPE_ADMIN.equalsIgnoreCase(nurseId)) {
            // Only admin can see all
            inpatients = doctorInpatientRepository.findActive();
        } else {
            try {
                com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
                String assignedWardCode = context.getAssignedWardCode();
                
                java.util.List<String> allCodes = context.getAllAssignedWardCodes();
                if (allCodes == null || allCodes.isEmpty()) {
                    if (assignedWardCode != null && !assignedWardCode.isEmpty()) {
                        inpatients = doctorInpatientRepository.findActiveByWard(assignedWardCode);
                    } else {
                        return java.util.Collections.emptyList();
                    }
                } else {
                    inpatients = doctorInpatientRepository.findActiveByWardsIn(allCodes);
                }
            } catch (Exception e) {
                System.err.println("CRITICAL: Error getting context for nurse " + nurseId + ": " + e.getMessage());
                return java.util.Collections.emptyList();
            }
        }
        
        List<NursePatientResponseDto> dtoList = mapDoctorInpatientsToDtoList(inpatients);

        if (nurseId != null && !AppConstants.STAFF_TYPE_ADMIN.equalsIgnoreCase(nurseId)) {
            try {
                com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
                String shiftLabel = context.getShiftLabel() != null ? context.getShiftLabel() : "General Duty";
                
                dtoList.forEach(dto -> {
                    dto.setShiftLabel(shiftLabel);
                });
            } catch (Exception e) {
                // Ignore context errors here, fallback to defaults
            }
        }

        return dtoList;
    }

    private List<NursePatientResponseDto> getDressingPatientsForNurse(String nurseId) {
        try {
            com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            String assignedRoom = context.getAssignedWardCode();
            
            if (assignedRoom == null || assignedRoom.isEmpty()) {
                return java.util.Collections.emptyList();
            }
            
            List<String> statuses = java.util.Arrays.asList("Pending", "In Progress", "Urgent");
            List<com.hms.Backend.doctor.model.DressingRequest> requests = dressingRequestRepository.findOutpatientRequestsByRoomAndStatuses(assignedRoom, statuses);
            
            return requests.stream().map(req -> {
                NursePatientResponseDto dto = new NursePatientResponseDto();
                dto.setId(req.getId() != null ? String.valueOf(req.getId()) : "");
                dto.setPatientId(req.getPatientId() != null ? req.getPatientId() : "");
                dto.setPatientName(req.getPatientName());
                dto.setDiagnosis(req.getDressingType() != null ? req.getDressingType() : "Dressing");
                dto.setRoom("Outpatient");
                dto.setBed(req.getDressingRoomName());
                dto.setStatus(req.getStatus());
                
                // Get age/gender
                Optional<PatientRegistration> regOpt = patientRegistrationRepository.findByPatientId(req.getPatientId());
                if (regOpt.isPresent()) {
                    PatientRegistration reg = regOpt.get();
                    dto.setAge(String.valueOf(reg.getAge()));
                    dto.setGender(reg.getGender());
                }
                
                dto.setShiftLabel(context.getShiftLabel() != null ? context.getShiftLabel() : "General Duty");
                return dto;
            }).collect(Collectors.toList());
        } catch (Exception e) {
            System.err.println("CRITICAL: Error getting dressing requests for nurse " + nurseId + ": " + e.getMessage());
            return java.util.Collections.emptyList();
        }
    }

    @Autowired
    private com.hms.Backend.admin.repository.OutpatientRoomAssignmentRepository outpatientRoomAssignmentRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.PatientAppointmentRepository patientAppointmentRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.AppointmentManagementRepository appointmentManagementRepository;

    @Autowired
    private com.hms.Backend.doctor.repository.DressingRequestRepository dressingRequestRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.OpdAppointmentRepository opdAppointmentRepository;


    public List<NursePatientResponseDto> getOutpatientsForNurse(String nurseId) {
        try {
            // First check if assigned to DRESSING
            try {
                com.hms.Backend.nurse.dto.NurseContextDto ctx = nurseContextService.getContextForNurse(nurseId);
                if ("DRESSING_NURSE".equalsIgnoreCase(ctx.getAssignmentType())) {
                    return getDressingPatientsForNurse(nurseId);
                }
            } catch (Exception e) {}

            java.time.LocalDate today = java.time.LocalDate.now();
            List<String> assignedDoctorNames = new java.util.ArrayList<>();

            List<com.hms.Backend.admin.model.OutpatientRoomAssignment> assignments = 
                    outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);

            if (assignments != null && !assignments.isEmpty()) {
                assignedDoctorNames.addAll(assignments.stream()
                        .map(com.hms.Backend.admin.model.OutpatientRoomAssignment::getDoctorName)
                        .filter(java.util.Objects::nonNull)
                        .collect(Collectors.toList()));
            }

            try {
                com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
                String targetName = context.getTargetName();
                if (targetName != null) {
                    String doctorName = targetName;
                    if (targetName.contains(" - ")) {
                        doctorName = targetName.substring(0, targetName.indexOf(" - ")).trim();
                    }
                    if (!doctorName.isEmpty() && !assignedDoctorNames.contains(doctorName)) {
                        assignedDoctorNames.add(doctorName);
                    }
                }
            } catch (Exception e) {}

            if (assignedDoctorNames.isEmpty()) {
                String assignedDept = null;
                try {
                    com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
                    if ("OUTPATIENT_NURSE".equalsIgnoreCase(context.getAssignmentType())) {
                        assignedDept = context.getAssignedDepartmentName();
                        if (assignedDept == null || assignedDept.isEmpty()) {
                            assignedDept = context.getAssignedWardCode();
                        }
                    }
                } catch (Exception e) {}

                if (assignedDept != null && !assignedDept.trim().isEmpty()) {
                    List<com.hms.Backend.admin.model.OutpatientRoomAssignment> activeRoomAssignments = 
                        outpatientRoomAssignmentRepository.findActiveAssignmentsByDate(today);
                    
                    if (activeRoomAssignments != null) {
                        String targetDept = assignedDept.trim().toLowerCase();
                        for (com.hms.Backend.admin.model.OutpatientRoomAssignment assignment : activeRoomAssignments) {
                            if (assignment.getRoomName() != null) {
                                String roomName = assignment.getRoomName().trim().toLowerCase();
                                if (roomName.contains(targetDept) || targetDept.contains(roomName)) {
                                    if (assignment.getDoctorName() != null) {
                                        assignedDoctorNames.add(assignment.getDoctorName());
                                    }
                                }
                            }
                        }
                    }
                }

                if (assignedDoctorNames.isEmpty()) {
                    return java.util.Collections.emptyList();
                }
            }

            List<NursePatientResponseDto> finalOutpatients = new java.util.ArrayList<>();
            List<String> processedPatientIds = new java.util.ArrayList<>();

            // 1. Fetch from Patient Appointments (Consultation)
            List<com.hms.Backend.receptionist.model.PatientAppointment> allTodayAppointments = 
                appointmentManagementRepository.findByAppointmentDateOrderByAppointmentTimeAsc(today.toString());

            if (allTodayAppointments != null) {
                for (com.hms.Backend.receptionist.model.PatientAppointment appt : allTodayAppointments) {
                    if (appt.getDoctorName() != null) {
                        String apptDoc = appt.getDoctorName().trim().toLowerCase().replace("dr.", "").replace("dr ", "").trim();
                        boolean match = assignedDoctorNames.stream().anyMatch(d -> {
                            String assignedDoc = d.trim().toLowerCase().replace("dr.", "").replace("dr ", "").trim();
                            return apptDoc.contains(assignedDoc) || assignedDoc.contains(apptDoc) || apptDoc.equalsIgnoreCase(assignedDoc);
                        });
                        
                        String stat = appt.getStatus() != null ? appt.getStatus() : "";
                        boolean isRelevantStatus = !stat.equalsIgnoreCase("Completed") && 
                                                   !stat.equalsIgnoreCase("Cancelled") && 
                                                   !stat.equalsIgnoreCase("Rescheduled");

                        if (match && isRelevantStatus) {
                            String pId = appt.getPatientId() != null ? appt.getPatientId() : "N/A";
                            if (!processedPatientIds.contains(pId) || pId.equals("N/A")) {
                                if (!pId.equals("N/A")) processedPatientIds.add(pId);
                                
                                java.util.Optional<com.hms.Backend.receptionist.model.PatientRegistration> regOpt = 
                                    pId.equals("N/A") ? java.util.Optional.empty() : patientRegistrationRepository.findByPatientId(pId);
                                
                                NursePatientResponseDto dto;
                                if (regOpt.isPresent()) {
                                    dto = mapRegToDto(regOpt.get());
                                } else {
                                    dto = new NursePatientResponseDto();
                                    dto.setPatientId(pId);
                                    dto.setPatientName(appt.getPatientName() != null ? appt.getPatientName() : "Unknown");
                                    dto.setAge("N/A");
                                    dto.setGender("Unknown");
                                    dto.setStatus("Pending");
                                }
                                
                                // dto.setDoctorName(appt.getDoctorName());
                                if (dto.getStatus() == null || dto.getStatus().equals("Pending")) {
                                    dto.setStatus(stat);
                                }
                                
                                // Make sure to fetch vitals status to accurately reflect the patient state
                                if (!pId.equals("N/A")) {
                                    List<com.hms.Backend.nurse.model.NurseVitals> vitalsList = nurseVitalsRepository.findByPatientIdOrderByRecordedAtDesc(pId);
                                    if (!vitalsList.isEmpty()) {
                                        com.hms.Backend.nurse.model.NurseVitals vitals = vitalsList.get(0);
                                        dto.setStatus(vitals.getStatus());
                                        dto.setLastVitalsTime(vitals.getRecordedAt() != null ? vitals.getRecordedAt().toString() : null);
                                    }
                                }
                                
                                finalOutpatients.add(dto);
                            }
                        }
                    }
                }
            }

            // 2. Fetch from OPD Appointments (Room Based Routing)
            try {
                com.hms.Backend.nurse.dto.NurseContextDto ctx = nurseContextService.getContextForNurse(nurseId);
                String assignedRoom = ctx.getAssignedWardCode();
                if (assignedRoom != null && !assignedRoom.trim().isEmpty()) {
                    List<com.hms.Backend.receptionist.model.OpdAppointment> roomOpds = 
                        opdAppointmentRepository.findByRoomNoIgnoreCaseAndDate(assignedRoom.trim(), today.toString());
                    if (roomOpds != null) {
                        for (com.hms.Backend.receptionist.model.OpdAppointment opd : roomOpds) {
                            String pId = opd.getPatientId();
                            String stat = opd.getStatus() != null ? opd.getStatus() : "";
                            boolean isRelevantStatus = !stat.equalsIgnoreCase("Completed") && 
                                                       !stat.equalsIgnoreCase("Cancelled") && 
                                                       !stat.equalsIgnoreCase("Rescheduled");
                            
                            if (pId != null && isRelevantStatus && !processedPatientIds.contains(pId)) {
                                processedPatientIds.add(pId);
                                java.util.Optional<com.hms.Backend.receptionist.model.PatientRegistration> regOpt = 
                                    patientRegistrationRepository.findByPatientId(pId);
                                    
                                NursePatientResponseDto dto;
                                if (regOpt.isPresent()) {
                                    dto = mapRegToDto(regOpt.get());
                                } else {
                                    dto = new NursePatientResponseDto();
                                    dto.setPatientId(pId);
                                    dto.setPatientName(opd.getPatientName() != null ? opd.getPatientName() : "Unknown");
                                    dto.setStatus("Pending");
                                }
                                
                                if (dto.getStatus() == null || dto.getStatus().equals("Pending")) {
                                    dto.setStatus(stat);
                                }
                                
                                List<com.hms.Backend.nurse.model.NurseVitals> vitalsList = nurseVitalsRepository.findByPatientIdOrderByRecordedAtDesc(pId);
                                if (!vitalsList.isEmpty()) {
                                    com.hms.Backend.nurse.model.NurseVitals vitals = vitalsList.get(0);
                                    dto.setStatus(vitals.getStatus());
                                    dto.setLastVitalsTime(vitals.getRecordedAt() != null ? vitals.getRecordedAt().toString() : null);
                                }

                                finalOutpatients.add(dto);
                            }
                        }
                    }
                }
            } catch (Exception e) {
                System.err.println("Error fetching OPD appointments for room: " + e.getMessage());
            }

            return finalOutpatients;
            
        } catch (Exception e) {
            e.printStackTrace();
            return java.util.Collections.emptyList();
        }
    }


    private NursePatientResponseDto mapRegToDto(com.hms.Backend.receptionist.model.PatientRegistration reg) {
        if (reg == null) return null;
        NursePatientResponseDto dto = new NursePatientResponseDto();
        dto.setId(reg.getPatientId());
        dto.setPatientId(reg.getPatientId());
        dto.setPatientName(reg.getName() != null ? reg.getName() : "Unknown");
        dto.setAge(reg.getAge() != null ? reg.getAge().toString() : "N/A");
        dto.setGender(reg.getGender() != null ? reg.getGender() : "Unknown");
        dto.setStatus("Pending");
        
        List<com.hms.Backend.nurse.model.NurseVitals> vitalsList = nurseVitalsRepository.findByPatientIdOrderByRecordedAtDesc(reg.getPatientId());
        if (!vitalsList.isEmpty()) {
            com.hms.Backend.nurse.model.NurseVitals vitals = vitalsList.get(0);
            dto.setStatus(vitals.getStatus());
            dto.setLastVitalsTime(vitals.getRecordedAt() != null ? vitals.getRecordedAt().toString() : null);
        }
        return dto;
    }

    public List<NursePatientResponseDto> getAllAdmittedPatients() {
        return getPatientsForNurse(null);
    }

    private List<NursePatientResponseDto> mapToDtoList(List<Inpatient> inpatients) {
        return inpatients.stream().map(inpatient -> {
            NursePatientResponseDto dto = new NursePatientResponseDto();
            dto.setId(inpatient.getId() != null ? inpatient.getId().toString() : "");
            dto.setPatientId(inpatient.getPatientId());
            dto.setPatientName(inpatient.getPatientName());
            dto.setDiagnosis(inpatient.getDiagnosis());
            dto.setRoom(inpatient.getWard());
            dto.setBed(inpatient.getRoom());
            dto.setDischargeDate(inpatient.getDischargeDate());
            dto.setShiftLabel("General Duty");
            
            // Default Status
            dto.setStatus("Stable"); 

            if (inpatient.getPatientId() != null) {
                Optional<PatientRegistration> regOpt = patientRegistrationRepository.findByPatientId(inpatient.getPatientId());
                if (regOpt.isPresent()) {
                    PatientRegistration reg = regOpt.get();
                    dto.setAge(reg.getAge() != null ? reg.getAge().toString() : "N/A");
                    dto.setGender(reg.getGender() != null ? reg.getGender() : "N/A");
                } else {
                    dto.setAge("N/A");
                    dto.setGender("N/A");
                }
            }

            NursePatientResponseDto.VitalsDto vitalsDto = new NursePatientResponseDto.VitalsDto();
            if (inpatient.getPatientId() != null) {
                // Use the correct repository method for latest vitals
                List<NurseVitals> vitalsList = nurseVitalsRepository.findByPatientIdOrderByRecordedAtDesc(inpatient.getPatientId());
                if (!vitalsList.isEmpty()) {
                    NurseVitals vitals = vitalsList.get(0);
                    if (vitals.getStatus() != null && !vitals.getStatus().isEmpty()) {
                        dto.setStatus(vitals.getStatus());
                    }
                    vitalsDto.setHr(vitals.getHeartRate() != null ? vitals.getHeartRate() : "-");
                    vitalsDto.setBp(vitals.getBloodPressure() != null ? vitals.getBloodPressure() : "-");
                    vitalsDto.setSpo2(vitals.getSpo2() != null ? vitals.getSpo2() : "-");
                    dto.setLastVitalsTime(vitals.getRecordedAt() != null ? vitals.getRecordedAt().toString() : null);
                } else {
                    vitalsDto.setHr("-");
                    vitalsDto.setBp("-");
                    vitalsDto.setSpo2("-");
                    dto.setLastVitalsTime(null);
                }
            }
            
            dto.setVitals(vitalsDto);
            return dto;
        }).collect(Collectors.toList());
    }

    public boolean canViewPatient(String nurseId, String patientId) {
        if (nurseId == null || AppConstants.STAFF_TYPE_ADMIN.equalsIgnoreCase(nurseId)) return true;
        try {
            com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            String role = context.getAssignmentType() != null ? context.getAssignmentType().toUpperCase() : "STAFF_NURSE";
            
            if ("HEAD_NURSE".equals(role)) return true;
            
            List<NursePatientResponseDto> scopedPatients = getPatientsForNurse(nurseId);
            if (scopedPatients != null) {
                return scopedPatients.stream().anyMatch(p -> p.getPatientId() != null && p.getPatientId().equals(patientId));
            }
        } catch (Exception e) {
            System.err.println("Error validating patient read access: " + e.getMessage());
        }
        return false;
    }

    public boolean canModifyPatient(String authenticatedNurseId, String patientId) {
        if (authenticatedNurseId == null) return false;
        if (AppConstants.STAFF_TYPE_ADMIN.equalsIgnoreCase(authenticatedNurseId)) return false; // Admin has no bedside write access
        
        try {
            com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(authenticatedNurseId);
            String role = context.getAssignmentType() != null ? context.getAssignmentType().toUpperCase() : "STAFF_NURSE";
            
            if ("HEAD_NURSE".equals(role)) return false; // Head Nurse is read-only
            
            List<NursePatientResponseDto> scopedPatients = getPatientsForNurse(authenticatedNurseId);
            if (scopedPatients != null) {
                return scopedPatients.stream().anyMatch(p -> p.getPatientId() != null && p.getPatientId().equals(patientId));
            }
        } catch (Exception e) {
            System.err.println("Error validating patient modify access: " + e.getMessage());
        }
        return false;
    }

    public List<Map<String, Object>> getBedsForNurse(String nurseId) {
        List<com.hms.Backend.admin.model.Bed> allBeds;
        if (nurseId == null || nurseId.isEmpty() || AppConstants.STAFF_TYPE_ADMIN.equalsIgnoreCase(nurseId)) {
            allBeds = bedRepository.findAll();
        } else {
            java.time.LocalDate today = java.time.LocalDate.now();
            List<com.hms.Backend.admin.model.NurseRoomAssignment> assignments = 
                    nurseRoomAssignmentRepository.findByNurseIdOnDate(nurseId, today);

            if (assignments.isEmpty()) {
                return new java.util.ArrayList<>();
            }

            List<String> assignedRooms = assignments.stream()
                    .map(com.hms.Backend.admin.model.NurseRoomAssignment::getRoomNumber)
                    .collect(Collectors.toList());

            allBeds = bedRepository.findAll().stream()
                    .filter(bed -> assignedRooms.contains(String.valueOf(bed.getBedNumber())))
                    .collect(Collectors.toList());
        }

        // Fetch all active inpatients to map admission dates
        List<Inpatient> activeInpatients = inpatientRepository.findByStatusNot(AppConstants.STATUS_DISCHARGED);
        Map<String, Inpatient> patientMap = activeInpatients.stream()
                .filter(i -> i.getPatientId() != null)
                .collect(Collectors.toMap(Inpatient::getPatientId, i -> i, (i1, i2) -> i1));
        
        // Map of RoomNumber -> Inpatient for faster lookup by bed
        Map<String, Inpatient> roomPatientMap = activeInpatients.stream()
                .filter(i -> i.getRoom() != null)
                .collect(Collectors.toMap(i -> i.getRoom(), i -> i, (i1, i2) -> i1));

        return allBeds.stream().map(bed -> {
            Map<String, Object> map = new java.util.HashMap<>();
            map.put("id", bed.getId());
            map.put("bedNumber", bed.getBedNumber());
            map.put("patientName", bed.getPatientName());
            map.put("doctorId", bed.getDoctorId());
            map.put("doctorName", bed.getDoctorName());
            map.put("status", bed.getStatus());
            map.put("wardUnit", bed.getWardUnit());
            map.put("roomType", bed.getRoomType());
            map.put("roomCategory", bed.getRoomCategory());
            
            // Try to find admission date
            Inpatient ip = roomPatientMap.get(String.valueOf(bed.getBedNumber()));
            if (ip != null) {
                map.put("admissionDate", ip.getAdmissionDate());
                map.put("patientId", ip.getPatientId());
                map.put("inpatientId", ip.getId());
            } else {
                map.put("admissionDate", null);
                map.put("patientId", null);
                map.put("inpatientId", null);
            }
            
            return map;
        }).collect(Collectors.toList());
    }

    @jakarta.transaction.Transactional
    public void transferPatient(com.hms.Backend.nurse.model.NurseTransfer transfer) {
        // 1. Find and update DoctorInpatient record
        com.hms.Backend.doctor.model.DoctorInpatient doctorInpatient = doctorInpatientRepository.findFirstByPatientIdOrderByIdDesc(transfer.getPatientId())
                .orElseThrow(() -> new RuntimeException("Patient not found in Doctor records"));
        doctorInpatient.setWard(transfer.getToWard());
        doctorInpatient.setBed(transfer.getToBed());
        doctorInpatientRepository.save(doctorInpatient);

        // 2. Try to update Receptionist Inpatient record as well
        Optional<Inpatient> inpatientOpt = inpatientRepository.findFirstByPatientIdAndStatusNotOrderByCreatedAtDesc(transfer.getPatientId(), "DISCHARGED");
        if (inpatientOpt.isPresent()) {
            Inpatient inpatient = inpatientOpt.get();
            inpatient.setWard(transfer.getToWard());
            inpatient.setRoom(transfer.getToBed());
            inpatientRepository.save(inpatient);
        }

        // 3. Update the OLD bed status to Available
        if (transfer.getFromWard() != null && transfer.getFromBed() != null && !transfer.getFromBed().isEmpty()) {
            try {
                int oldBedNum = Integer.parseInt(transfer.getFromBed());
                Optional<com.hms.Backend.admin.model.Bed> oldBedOpt = bedRepository.findByWardUnitAndBedNumber(transfer.getFromWard(), oldBedNum);
                if (oldBedOpt.isPresent()) {
                    com.hms.Backend.admin.model.Bed oldBed = oldBedOpt.get();
                    oldBed.setStatus("Available");
                    oldBed.setPatientName(null);
                    oldBed.setDoctorId(null);
                    oldBed.setDoctorName(null);
                    bedRepository.save(oldBed);
                }
            } catch (NumberFormatException e) {
                // Ignore or log error
            }
        }

        // 4. Update the NEW bed status to Occupied
        if (transfer.getToWard() != null && transfer.getToBed() != null && !transfer.getToBed().isEmpty()) {
            try {
                int newBedNum = Integer.parseInt(transfer.getToBed());
                Optional<com.hms.Backend.admin.model.Bed> newBedOpt = bedRepository.findByWardUnitAndBedNumber(transfer.getToWard(), newBedNum);
                if (newBedOpt.isPresent()) {
                    com.hms.Backend.admin.model.Bed newBed = newBedOpt.get();
                    newBed.setStatus("Occupied");
                    newBed.setPatientName(doctorInpatient.getPatientName());
                    newBed.setDoctorId(doctorInpatient.getDoctorId());
                    newBed.setDoctorName(doctorInpatient.getDoctorName());
                    bedRepository.save(newBed);
                } else {
                    throw new RuntimeException("Target bed not found: " + transfer.getToWard() + " - " + transfer.getToBed());
                }
            } catch (NumberFormatException e) {
                throw new RuntimeException("Invalid target bed number: " + transfer.getToBed());
            }
        }
    }

    public com.hms.Backend.nurse.dto.NursePatientResponseDto getPatientById(String patientId) {
        // Try Inpatient first (Active only)
        Optional<Inpatient> inpatientOpt = inpatientRepository.findFirstByPatientIdAndStatusNotOrderByCreatedAtDesc(patientId, "DISCHARGED");
        if (inpatientOpt.isPresent()) {
            return mapToDtoList(java.util.Collections.singletonList(inpatientOpt.get())).get(0);
        }
        
        // If not found in Inpatient, try PatientRegistration (Outpatient/Walk-in)
        Optional<PatientRegistration> regOpt = patientRegistrationRepository.findByPatientId(patientId);
        if (regOpt.isPresent()) {
            return mapRegToDto(regOpt.get());
        }
        
        return null;
    }

    public NurseVitals saveVitals(NurseVitals vitals) {
        return nurseVitalsRepository.save(vitals);
    }

    // --- Service Charge Specific Scope Methods ---
    
    public List<NursePatientResponseDto> getServiceChargePatientsForNurse(String nurseId, com.hms.Backend.nurse.dto.NurseContextDto context) {
        String role = context.getAssignmentType() != null ? context.getAssignmentType().toUpperCase() : "STAFF_NURSE";
        
        if ("HEAD_NURSE".equals(role)) {
            return java.util.Collections.emptyList();
        }
        
        if ("OUTPATIENT_NURSE".equals(role)) {
            return getOutpatientsForNurse(nurseId);
        }
        
        if ("OT_NURSE".equals(role)) {
            // If explicit support is missing, do not fake broad access. Return empty.
            return java.util.Collections.emptyList();
        }
        
        if ("DRESSING_NURSE".equals(role)) {
            return getDressingPatientsForNurse(context);
        }
        
        // STAFF_NURSE, WARD_INCHARGE_NURSE, ICU_NURSE
        return getPatientsForNurse(nurseId);
    }

    public boolean validateServiceChargePatientScope(String patientId, String patientType, String nurseId, com.hms.Backend.nurse.dto.NurseContextDto context) {
        String role = context.getAssignmentType() != null ? context.getAssignmentType().toUpperCase() : "STAFF_NURSE";
        
        if ("HEAD_NURSE".equals(role)) return false;
        
        if ("OUTPATIENT".equalsIgnoreCase(patientType)) {
            if ("OUTPATIENT_NURSE".equals(role)) {
                return getOutpatientsForNurse(nurseId).stream().anyMatch(p -> p.getPatientId().equals(patientId));
            }
            if ("DRESSING_NURSE".equals(role)) {
                return getDressingPatientsForNurse(context).stream().anyMatch(p -> p.getPatientId().equals(patientId));
            }
            return false;
        }
        
        if ("INPATIENT".equalsIgnoreCase(patientType)) {
            if ("OT_NURSE".equals(role) || "DRESSING_NURSE".equals(role) || "OUTPATIENT_NURSE".equals(role)) {
                return false;
            }
            // For Ward/Staff/ICU nurses, check if patient belongs to their assigned ward
            List<NursePatientResponseDto> scopedPatients = getServiceChargePatientsForNurse(nurseId, context);
            return scopedPatients.stream().anyMatch(p -> p.getPatientId().equals(patientId));
        }
        
        return false;
    }

    private List<NursePatientResponseDto> getDressingPatientsForNurse(com.hms.Backend.nurse.dto.NurseContextDto context) {
        String roomName = context.getAssignedWardCode() != null ? context.getAssignedWardCode() : "Dressing/Wound Care unit";
        List<String> statuses = java.util.Arrays.asList("Pending", "Accepted", "Completed");
        List<com.hms.Backend.doctor.model.DressingRequest> requests = dressingRequestRepository.findOutpatientRequestsByRoomAndStatuses(roomName, statuses);
        
        return requests.stream()
            .map(req -> {
                NursePatientResponseDto dto = new NursePatientResponseDto();
                dto.setPatientId(req.getPatientId());
                dto.setPatientName(req.getPatientName());
                dto.setRoom(req.getDressingRoomName());
                return dto;
            })
            // distinct by patientId
            .collect(Collectors.collectingAndThen(
                Collectors.toMap(NursePatientResponseDto::getPatientId, p -> p, (existing, replacement) -> existing),
                m -> new java.util.ArrayList<>(m.values())
            ));
    }

    private String resolveNurseId(String token) {
        if (token != null && token.startsWith("Bearer ")) {
            return jwtUtil.extractUsername(token.substring(7));
        }
        throw new IllegalArgumentException("Unauthorized: Invalid token");
    }

    @org.springframework.transaction.annotation.Transactional
    public void assignBedToPatient(String patientId, String bedNumberStr, String token) {
        String nurseId = resolveNurseId(token);
        com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
        String assignedWard = context.getAssignedWardCode();
        if (assignedWard == null || assignedWard.trim().isEmpty()) {
            throw new IllegalArgumentException("No active ward assignment for today.");
        }

        // 1. Lock Patient First
        List<com.hms.Backend.doctor.model.DoctorInpatient> patients = doctorInpatientRepository.findWithLockByPatientIdAndStatusActive(patientId);
        if (patients.isEmpty()) {
            throw new IllegalArgumentException("Patient does not have an active inpatient admission.");
        }
        com.hms.Backend.doctor.model.DoctorInpatient patient = patients.get(0);

        // Validation against assigned ward
        if (patient.getWard() == null || !patient.getWard().equalsIgnoreCase(assignedWard)) {
            throw new IllegalArgumentException("Patient does not belong to your assigned ward.");
        }

        if (patient.getBed() != null && !patient.getBed().trim().isEmpty() && !patient.getBed().equals("-")) {
            throw new IllegalArgumentException("Patient is already assigned to a bed.");
        }

        int bedNumber = Integer.parseInt(bedNumberStr);

        // 2. Lock Destination Bed
        com.hms.Backend.admin.model.Bed bed = bedRepository.findWithLockByWardUnitAndBedNumber(assignedWard, bedNumber)
                .orElseThrow(() -> new IllegalArgumentException("Bed not found in your assigned ward"));

        if (!"Available".equals(bed.getStatus())) {
            throw new IllegalArgumentException("Selected bed is not available");
        }

        // 3. Update Patient
        patient.setBed(bedNumberStr);
        doctorInpatientRepository.save(patient);

        // 4. Update Bed
        bed.setStatus("Occupied");
        bed.setPatientId(patient.getPatientId());
        bed.setPatientName(patient.getPatientName());
        bed.setDoctorId(patient.getDoctorId());
        bed.setDoctorName(patient.getDoctorName());
        bedRepository.save(bed);

        // 5. Sync with Receptionist Inpatient entity
        java.util.Optional<com.hms.Backend.receptionist.model.Inpatient> receptionistInpatientOpt = inpatientRepository.findFirstByPatientIdAndStatusOrderByCreatedAtDesc(patientId, "ADMITTED");
        if (receptionistInpatientOpt.isPresent()) {
            com.hms.Backend.receptionist.model.Inpatient receptionistInpatient = receptionistInpatientOpt.get();
            receptionistInpatient.setRoom(bedNumberStr);
            inpatientRepository.save(receptionistInpatient);
        }
    }

    @org.springframework.transaction.annotation.Transactional
    public void moveBedWithinWard(String patientId, String toBedStr, String token) {
        String nurseId = resolveNurseId(token);
        com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
        String assignedWard = context.getAssignedWardCode();
        if (assignedWard == null || assignedWard.trim().isEmpty()) {
            throw new IllegalArgumentException("No active ward assignment for today.");
        }

        // 1. Lock Patient First
        List<com.hms.Backend.doctor.model.DoctorInpatient> patients = doctorInpatientRepository.findWithLockByPatientIdAndStatusActive(patientId);
        if (patients.isEmpty()) {
            throw new IllegalArgumentException("Patient does not have an active inpatient admission.");
        }
        com.hms.Backend.doctor.model.DoctorInpatient patient = patients.get(0);

        if (patient.getWard() == null || !patient.getWard().equalsIgnoreCase(assignedWard)) {
            throw new IllegalArgumentException("Patient does not belong to your assigned ward.");
        }

        String fromBedStr = patient.getBed();
        if (fromBedStr == null || fromBedStr.trim().isEmpty() || fromBedStr.equals("-")) {
            throw new IllegalArgumentException("Patient currently has no bed assigned. Use Assign Bed instead.");
        }

        if (fromBedStr.equals(toBedStr)) {
            throw new IllegalArgumentException("Destination bed is the same as the current bed.");
        }

        int fromBedNumber;
        int toBedNumber;
        try {
            fromBedNumber = Integer.parseInt(fromBedStr);
            toBedNumber = Integer.parseInt(toBedStr);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Invalid bed number format.");
        }

        com.hms.Backend.admin.model.Bed fromBed = null;
        com.hms.Backend.admin.model.Bed toBed = null;

        // 2. Lock Beds Deterministically
        if (fromBedNumber < toBedNumber) {
            fromBed = bedRepository.findWithLockByWardUnitAndBedNumber(assignedWard, fromBedNumber)
                    .orElseThrow(() -> new IllegalArgumentException("Consistency Error: Current bed not found."));
            toBed = bedRepository.findWithLockByWardUnitAndBedNumber(assignedWard, toBedNumber)
                    .orElseThrow(() -> new IllegalArgumentException("Destination bed not found in your assigned ward."));
        } else {
            toBed = bedRepository.findWithLockByWardUnitAndBedNumber(assignedWard, toBedNumber)
                    .orElseThrow(() -> new IllegalArgumentException("Destination bed not found in your assigned ward."));
            fromBed = bedRepository.findWithLockByWardUnitAndBedNumber(assignedWard, fromBedNumber)
                    .orElseThrow(() -> new IllegalArgumentException("Consistency Error: Current bed not found."));
        }

        if (!patientId.equals(fromBed.getPatientId())) {
            throw new IllegalArgumentException("Consistency Error: Current bed does not belong to this patient.");
        }

        if (!"Available".equals(toBed.getStatus())) {
            throw new IllegalArgumentException("Destination bed is no longer available.");
        }

        // 3. Clear Old Bed
        fromBed.setStatus("Available");
        fromBed.setPatientId(null);
        fromBed.setPatientName(null);
        fromBed.setDoctorId(null);
        fromBed.setDoctorName(null);
        bedRepository.save(fromBed);

        // 4. Update Patient
        patient.setBed(toBedStr);
        doctorInpatientRepository.save(patient);

        // 5. Occupy New Bed
        toBed.setStatus("Occupied");
        toBed.setPatientId(patient.getPatientId());
        toBed.setPatientName(patient.getPatientName());
        toBed.setDoctorId(patient.getDoctorId());
        toBed.setDoctorName(patient.getDoctorName());
        bedRepository.save(toBed);

        // 6. Sync with Receptionist Inpatient entity
        java.util.Optional<com.hms.Backend.receptionist.model.Inpatient> receptionistInpatientOpt = inpatientRepository.findFirstByPatientIdAndStatusOrderByCreatedAtDesc(patientId, "ADMITTED");
        if (receptionistInpatientOpt.isPresent()) {
            com.hms.Backend.receptionist.model.Inpatient receptionistInpatient = receptionistInpatientOpt.get();
            receptionistInpatient.setRoom(toBedStr);
            inpatientRepository.save(receptionistInpatient);
        }
    }
    public void completeOpdVisit(String patientId) {
        // 1. Mark OpdAppointment as Completed
        java.time.LocalDate today = java.time.LocalDate.now();
        List<com.hms.Backend.receptionist.model.OpdAppointment> opds = opdAppointmentRepository.findAll();
        boolean found = false;
        for (com.hms.Backend.receptionist.model.OpdAppointment opd : opds) {
            if (patientId.equals(opd.getPatientId()) && opd.getDate() != null && opd.getDate().startsWith(today.toString()) && !"Completed".equalsIgnoreCase(opd.getStatus())) {
                opd.setStatus("Completed");
                opdAppointmentRepository.save(opd);
                found = true;
            }
        }
        
        // 2. Mark PatientAppointment as Completed
        List<com.hms.Backend.receptionist.model.PatientAppointment> appts = appointmentManagementRepository.findByAppointmentDateOrderByAppointmentTimeAsc(today.toString());
        if (appts != null) {
            for (com.hms.Backend.receptionist.model.PatientAppointment appt : appts) {
                if (patientId.equals(appt.getPatientId()) && !"Completed".equalsIgnoreCase(appt.getStatus())) {
                    appt.setStatus("Completed");
                    appointmentManagementRepository.save(appt);
                    found = true;
                }
            }
        }
        
        if (!found) {
            System.out.println("No active OPD appointment found today for patient: " + patientId);
        }
    }

}