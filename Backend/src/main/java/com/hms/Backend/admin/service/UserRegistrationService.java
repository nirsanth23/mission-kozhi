package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.UserRegistrationRequest;
import com.hms.Backend.admin.model.*;
import com.hms.Backend.admin.repository.*;
import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.Base64;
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
  private UserRepository userRepository;

  @Autowired
  private PasswordEncoder passwordEncoder;

  @Autowired
  private JavaMailSender mailSender;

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

    // 2. Generate random password
    String rawPassword = generateRandomPassword();

    // 3. Save to global login users table
    createGlobalUserAccount(newId, rawPassword, role, request.getName());

    // 4. Send email asynchronously to avoid blocking the request
    sendWelcomeEmailAsync(request.getEmail(), request.getName(), newId, rawPassword);

    Map<String, Object> response = new HashMap<>();
    response.put("message", role + " registered successfully. Credentials sent to email.");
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

  private String generateRandomPassword() {
    SecureRandom random = new SecureRandom();
    byte[] bytes = new byte[6]; // 6 bytes = 8 base64 chars
    random.nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }

  private void createGlobalUserAccount(String username, String rawPassword, String role, String fullName) {
    User user = new User();
    user.setUsername(username);
    user.setPassword(passwordEncoder.encode(rawPassword));
    // Convert "Lab Technician" -> "LAB_TECHNICIAN", "Doctor" -> "DOCTOR"
    user.setRole(role.toUpperCase().replace(" ", "_"));
    user.setFullName(fullName);
    user.setEnabled(true);
    userRepository.save(user);
  }

  private void sendWelcomeEmailAsync(String email, String fullName, String username, String rawPassword) {
    // Fire and forget using a new thread so it doesn't block the UI
    new Thread(() -> {
      try {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(email);
        message.setSubject("Welcome to HMS - Your Login Credentials");
        message.setText("Dear " + fullName + ",\n\n"
            + "An administrator has created your staff account for the Hospital Management System.\n\n"
            + "Your login details are:\n"
            + "Username: " + username + "\n"
            + "Password: " + rawPassword + "\n\n"
            + "Please log in and change your password as soon as possible.\n\n"
            + "Best regards,\nHMS Administration");
        mailSender.send(message);
        System.out.println("Welcome email sent to " + email);
      } catch (Exception e) {
        System.err.println("Failed to send welcome email to " + email + ": " + e.getMessage());
      }
    }).start();
  }
}
