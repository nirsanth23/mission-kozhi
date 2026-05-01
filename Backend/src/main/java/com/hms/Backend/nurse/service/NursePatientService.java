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

@Service
public class NursePatientService {
    @Autowired
    private InpatientRepository inpatientRepository;
    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;
    @Autowired
    private com.hms.Backend.admin.repository.BedRepository bedRepository;

    @Autowired
    private NurseVitalsRepository nurseVitalsRepository;

    @Autowired
    private com.hms.Backend.admin.repository.NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    public List<NursePatientResponseDto> getPatientsForNurse(String nurseId) {
        List<Inpatient> inpatients;
        
        if (nurseId == null || nurseId.isEmpty() || "admin".equalsIgnoreCase(nurseId)) {
            inpatients = inpatientRepository.findByStatusNot("DISCHARGED");
        } else {
            java.time.LocalDate today = java.time.LocalDate.now();
            List<com.hms.Backend.admin.model.NurseRoomAssignment> assignments = 
                    nurseRoomAssignmentRepository.findByNurseIdOnDate(nurseId, today);
            
            if (assignments.isEmpty()) {
                return java.util.Collections.emptyList();
            }
            
            List<String> assignedRooms = assignments.stream()
                    .map(com.hms.Backend.admin.model.NurseRoomAssignment::getRoomNumber)
                    .collect(Collectors.toList());
            
            inpatients = inpatientRepository.findByStatusNot("DISCHARGED").stream()
                    .filter(i -> assignedRooms.contains(i.getRoom()))
                    .collect(Collectors.toList());
        }
        
        List<NursePatientResponseDto> dtoList = mapToDtoList(inpatients);

        if (nurseId != null && !"admin".equalsIgnoreCase(nurseId)) {
            java.time.LocalDate today = java.time.LocalDate.now();
            List<com.hms.Backend.admin.model.NurseRoomAssignment> assignments = 
                    nurseRoomAssignmentRepository.findByNurseIdOnDate(nurseId, today);
                    
            Map<String, String> roomShiftMap = assignments.stream()
                    .collect(Collectors.toMap(com.hms.Backend.admin.model.NurseRoomAssignment::getRoomNumber, 
                                            a -> a.getShiftLabel() != null ? a.getShiftLabel() : "General Duty",
                                            (s1, s2) -> s1));

            dtoList.forEach(dto -> {
                if (roomShiftMap.containsKey(dto.getBed())) {
                    dto.setShiftLabel(roomShiftMap.get(dto.getBed()));
                }
            });
        }

        return dtoList;
    }

    @Autowired
    private com.hms.Backend.admin.repository.OutpatientRoomAssignmentRepository outpatientRoomAssignmentRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.PatientAppointmentRepository patientAppointmentRepository;

    public List<NursePatientResponseDto> getOutpatientsForNurse(String nurseId) {
        try {
            if (nurseId == null || nurseId.isEmpty() || "admin".equalsIgnoreCase(nurseId)) {
                return patientRegistrationRepository.findAll().stream()
                        .filter(p -> p != null && p.getPatientId() != null)
                        .map(this::mapRegToDto)
                        .filter(java.util.Objects::nonNull)
                        .collect(Collectors.toList());
            }

            java.time.LocalDate today = java.time.LocalDate.now();
            List<com.hms.Backend.admin.model.OutpatientRoomAssignment> assignments = 
                    outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);

            if (assignments == null || assignments.isEmpty()) {
                return java.util.Collections.emptyList();
            }

            List<String> assignedDoctorIds = assignments.stream()
                    .map(com.hms.Backend.admin.model.OutpatientRoomAssignment::getDoctorId)
                    .filter(java.util.Objects::nonNull)
                    .collect(Collectors.toList());

            if (assignedDoctorIds.isEmpty()) {
                return java.util.Collections.emptyList();
            }

            // Fetch appointments for these doctors today
            List<com.hms.Backend.receptionist.model.PatientAppointment> appointments = 
                    patientAppointmentRepository.findByDoctorDoctorIdInAndAppointmentDate(assignedDoctorIds, today.toString());

            if (appointments == null || appointments.isEmpty()) {
                return java.util.Collections.emptyList();
            }

            List<String> patientIds = appointments.stream()
                    .filter(a -> a.getPatient() != null)
                    .map(a -> a.getPatient().getPatientId())
                    .filter(java.util.Objects::nonNull)
                    .distinct()
                    .collect(Collectors.toList());

            if (patientIds.isEmpty()) {
                return java.util.Collections.emptyList();
            }

            // Optimized batch fetch for registrations
            return patientRegistrationRepository.findByPatientIdIn(patientIds).stream()
                    .map(this::mapRegToDto)
                    .filter(java.util.Objects::nonNull)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            System.err.println("CRITICAL: Error in getOutpatientsForNurse: " + e.getMessage());
            e.printStackTrace();
            return java.util.Collections.emptyList();
        }
    }

    private NursePatientResponseDto mapRegToDto(PatientRegistration reg) {
        if (reg == null) return null;
        NursePatientResponseDto dto = new NursePatientResponseDto();
        dto.setPatientId(reg.getPatientId());
        dto.setPatientName(reg.getName());
        dto.setAge(reg.getAge() != null ? reg.getAge().toString() : "N/A");
        dto.setGender(reg.getGender());
        dto.setStatus("Outpatient");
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
                } else {
                    vitalsDto.setHr("-");
                    vitalsDto.setBp("-");
                    vitalsDto.setSpo2("-");
                }
            }
            
            dto.setVitals(vitalsDto);
            return dto;
        }).collect(Collectors.toList());
    }

    public boolean hasAccessToPatient(String nurseId, String patientId) {
        if (nurseId == null || nurseId.isEmpty() || "admin".equalsIgnoreCase(nurseId)) {
            return true; // Admin or Global access
        }

        java.time.LocalDate today = java.time.LocalDate.now();
        
        // Check Inpatient Assignments
        List<com.hms.Backend.admin.model.NurseRoomAssignment> assignments = 
                nurseRoomAssignmentRepository.findByNurseIdOnDate(nurseId, today);
        
        for (com.hms.Backend.admin.model.NurseRoomAssignment assignment : assignments) {
            boolean isAssignedToRoom = inpatientRepository.findByRoomAndStatusNot(assignment.getRoomNumber(), "DISCHARGED").stream()
                    .anyMatch(i -> patientId.equals(i.getPatientId()));
            if (isAssignedToRoom) return true;
        }

        // Check Outpatient Assignments
        List<com.hms.Backend.admin.model.OutpatientRoomAssignment> opdAssignments = 
                outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);
        
        if (!opdAssignments.isEmpty()) {
            List<String> assignedDoctorIds = opdAssignments.stream()
                    .map(com.hms.Backend.admin.model.OutpatientRoomAssignment::getDoctorId)
                    .collect(Collectors.toList());
            
            boolean hasAppointment = patientAppointmentRepository.findByDoctorDoctorIdInAndAppointmentDate(assignedDoctorIds, today.toString()).stream()
                    .anyMatch(a -> a.getPatient() != null && patientId.equals(a.getPatient().getPatientId()));
            
            if (hasAppointment) return true;
        }

        return false;
    }

    public List<com.hms.Backend.admin.model.Bed> getBedsForNurse(String nurseId) {
        if (nurseId == null || nurseId.isEmpty() || "admin".equalsIgnoreCase(nurseId)) {
            return bedRepository.findAll();
        }

        java.time.LocalDate today = java.time.LocalDate.now();
        List<com.hms.Backend.admin.model.NurseRoomAssignment> assignments = 
                nurseRoomAssignmentRepository.findByNurseIdOnDate(nurseId, today);

        if (assignments.isEmpty()) {
            return new java.util.ArrayList<>();
        }

        List<String> assignedRooms = assignments.stream()
                .map(com.hms.Backend.admin.model.NurseRoomAssignment::getRoomNumber)
                .collect(Collectors.toList());

        return bedRepository.findAll().stream()
                .filter(bed -> assignedRooms.contains(String.valueOf(bed.getBedNumber())))
                .collect(Collectors.toList());
    }

    public NurseVitals saveVitals(NurseVitals vitals) {
        return nurseVitalsRepository.save(vitals);
    }
}
