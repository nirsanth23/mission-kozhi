package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.UserRegistrationRequest;
import com.hms.Backend.admin.model.*;
import com.hms.Backend.admin.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class UserRegistrationService {

  @Autowired
  private DoctorRepository doctorRepository;
  @Autowired
  private NurseRepository nurseRepository;
  @Autowired
  private PharmacistRepository pharmacistRepository;
  @Autowired
  private LabTechnicianRepository labTechnicianRepository;
  @Autowired
  private ReceptionistRepository receptionistRepository;

  @Autowired
  private UserValidationService validationService;

  public Map<String, Object> registerUser(UserRegistrationRequest request) {
    // 1. Validate uniqueness globally
    validationService.validateEmailNotTaken(request.getEmail());
    validationService.validateNicNotTaken(request.getNic());
    validationService.validatePhoneNotTaken(request.getPhone());

    String role = request.getRole();
    String newId = "";

    switch (role) {
      case "Doctor":
        Doctor doctor = new Doctor();
        doctor.setName(request.getName());
        doctor.setNic(request.getNic());
        doctor.setDob(request.getDob());
        doctor.setPhoneCode(request.getPhoneCode());
        doctor.setPhone(request.getPhone());
        doctor.setEmail(request.getEmail());
        doctor.setSpecialization(request.getSpecialization());
        doctor.setLicenseNumber(request.getLicenseNumber());
        newId = generateNextId("HMS-DOC-", doctorRepository.findLastDoctorId());
        doctor.setDoctorId(newId);
        doctorRepository.save(doctor);
        break;

      case "Nurse":
        Nurse nurse = new Nurse();
        nurse.setName(request.getName());
        nurse.setNic(request.getNic());
        nurse.setDob(request.getDob());
        nurse.setPhoneCode(request.getPhoneCode());
        nurse.setPhone(request.getPhone());
        nurse.setEmail(request.getEmail());

        newId = generateNextId("HMS-NUR-", nurseRepository.findLastNurseId());
        nurse.setNurseId(newId);
        nurseRepository.save(nurse);
        break;

      case "Pharmacist":
        Pharmacist pharmacist = new Pharmacist();
        pharmacist.setName(request.getName());
        pharmacist.setNic(request.getNic());
        pharmacist.setDob(request.getDob());
        pharmacist.setPhoneCode(request.getPhoneCode());
        pharmacist.setPhone(request.getPhone());
        pharmacist.setEmail(request.getEmail());
        pharmacist.setLicenseNumber(request.getLicenseNumber());

        newId = generateNextId("HMS-PHR-", pharmacistRepository.findLastPharmacistId());
        pharmacist.setPharmacistId(newId);
        pharmacistRepository.save(pharmacist);
        break;

      case "Lab Technician":
        LabTechnician labTech = new LabTechnician();
        labTech.setName(request.getName());
        labTech.setNic(request.getNic());
        labTech.setDob(request.getDob());
        labTech.setPhoneCode(request.getPhoneCode());
        labTech.setPhone(request.getPhone());
        labTech.setEmail(request.getEmail());
        labTech.setAssignedLab(request.getLab());

        newId = generateNextId("HMS-LAB-", labTechnicianRepository.findLastLabTechId());
        labTech.setLabTechId(newId);
        labTechnicianRepository.save(labTech);
        break;

      case "Receptionist":
        Receptionist receptionist = new Receptionist();
        receptionist.setName(request.getName());
        receptionist.setNic(request.getNic());
        receptionist.setDob(request.getDob());
        receptionist.setPhoneCode(request.getPhoneCode());
        receptionist.setPhone(request.getPhone());
        receptionist.setEmail(request.getEmail());

        newId = generateNextId("HMS-REC-", receptionistRepository.findLastReceptionistId());
        receptionist.setReceptionistId(newId);
        receptionistRepository.save(receptionist);
        break;

      default:
        throw new IllegalArgumentException("Invalid user role: " + role);
    }

    Map<String, Object> response = new HashMap<>();
    response.put("message", role + " registered successfully");
    response.put("generatedId", newId);
    return response;
  }

  private String generateNextId(String prefix, String lastId) {
    if (lastId == null || lastId.isEmpty()) {
      return prefix + "001";
    }
    try {
      // Extract the number part, e.g., "HMS-DOC-012" -> "012"
      String numberStr = lastId.substring(prefix.length());
      int nextNumber = Integer.parseInt(numberStr) + 1;
      // Format back to 3 digits like "%03d"
      return prefix + String.format("%03d", nextNumber);
    } catch (Exception e) {
      // Fallback just in case
      return prefix + System.currentTimeMillis();
    }
  }
}
