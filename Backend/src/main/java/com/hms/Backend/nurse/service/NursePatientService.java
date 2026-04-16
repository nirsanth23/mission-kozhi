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
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class NursePatientService {
    @Autowired
    private InpatientRepository inpatientRepository;
    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;
    @Autowired
    private NurseVitalsRepository nurseVitalsRepository;

    public List<NursePatientResponseDto> getAllAdmittedPatients() {
        List<Inpatient> inpatients = inpatientRepository.findAll();
        
        return inpatients.stream().map(inpatient -> {
            NursePatientResponseDto dto = new NursePatientResponseDto();
            dto.setId(inpatient.getId() != null ? inpatient.getId().toString() : "");
            dto.setPatientId(inpatient.getPatientId());
            dto.setPatientName(inpatient.getPatientName());
            dto.setDiagnosis(inpatient.getDiagnosis());
            dto.setRoom(inpatient.getWard());
            dto.setBed(inpatient.getRoom());
            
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
            } else {
                dto.setAge("N/A");
                dto.setGender("N/A");
            }

            NursePatientResponseDto.VitalsDto vitalsDto = new NursePatientResponseDto.VitalsDto();
            if (inpatient.getPatientId() != null) {
                Optional<NurseVitals> vitalsOpt = nurseVitalsRepository.findFirstByPatientIdOrderByRecordedAtDesc(inpatient.getPatientId());
                if (vitalsOpt.isPresent()) {
                    NurseVitals vitals = vitalsOpt.get();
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
            } else {
                vitalsDto.setHr("-");
                vitalsDto.setBp("-");
                vitalsDto.setSpo2("-");
            }
            
            dto.setVitals(vitalsDto);
            return dto;
        }).collect(Collectors.toList());
    }

    public NurseVitals saveVitals(NurseVitals vitals) {
        return nurseVitalsRepository.save(vitals);
    }
}
