package com.hms.Backend.receptionist.service;

import com.hms.Backend.nurse.model.NurseExtraService;
import com.hms.Backend.receptionist.repository.LabServicesRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class LabServicesService {

    @Autowired
    private LabServicesRepository labServicesRepository;

    public List<NurseExtraService> getOutpatientExtraServices() {
        return labServicesRepository.findByPatientTypeOrderByCreatedAtDesc("OUTPATIENT");
    }
}
