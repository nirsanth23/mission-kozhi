package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.UserRegistrationRequest;
import com.hms.Backend.admin.dto.UserProfileUpdateRequest;
import com.hms.Backend.admin.model.*;
import com.hms.Backend.admin.repository.*;
import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;
import com.hms.Backend.admin.repository.PasswordPolicyRepository;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;

import java.security.SecureRandom;
import java.util.*;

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
  private PasswordPolicyRepository passwordPolicyRepository;

  @Autowired
  private PasswordEncoder passwordEncoder;

  @Autowired
  private JavaMailSender mailSender;

  @Value("${spring.mail.username:noreply@healingnestcare.com}")
  private String fromEmail;

  @Autowired
  private UserValidationService validationService;

  @Autowired
  private com.hms.Backend.login.service.StaffPasswordResetService staffPasswordResetService;

  @Autowired
  private PatientAppointmentRepository patientAppointmentRepository;

  @Autowired
  private AdminDutyShiftAssignmentRepository adminDutyShiftAssignmentRepository;

  // Resolves the staff ID from numeric ID and role
  private String resolveStaffId(Long id, String role) {
    switch (role) {
      case "Doctor":
        return doctorRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Doctor not found")).getDoctorId();
      case "Nurse":
        return nurseRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Nurse not found")).getNurseId();
      case "Pharmacist":
        return pharmacistRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Pharmacist not found")).getPharmacistId();
      case "Lab Technician":
        return labTechnicianRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Lab Technician not found")).getLabTechId();
      case "Receptionist":
        return receptionistRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Receptionist not found")).getReceptionistId();
      default:
        throw new IllegalArgumentException("Invalid role specified.");
    }
  }

  // Trigger a secure password reset email for an internal user
  public Map<String, Object> sendPasswordResetLink(Long id, String role) {
    String staffId = resolveStaffId(id, role);
    staffPasswordResetService.forgotPassword(staffId);

    Map<String, Object> response = new HashMap<>();
    response.put("message", "A password reset link has been sent to the user's registered email address.");
    return response;
  }

  // Register a new internal staff member
  public Map<String, Object> registerUser(UserRegistrationRequest request) {
    // Validate uniqueness globally
    validationService.validateEmailNotTaken(request.getEmail());
    validationService.validateNicNotTaken(request.getNic());
    validationService.validatePhoneNotTaken(request.getPhone());
    validationService.validateLicenseNumber(request.getLicenseNumber(), request.getRole());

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
        doctor.setLicenseNumber(validationService.sanitizeLicenseNumber(request.getLicenseNumber()));
        doctor.setWardNumber(null); // ward must be null during registration
        if (request.getProfilePic() != null)
          doctor.setProfilePic(request.getProfilePic());
        if (request.getNicImage() != null)
          doctor.setNicImage(request.getNicImage());
        newId = generateNextAvailableId("HMS-DOC-", doctorRepository.findAllDoctorIds());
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
        if (request.getProfilePic() != null)
          nurse.setProfilePic(request.getProfilePic());
        if (request.getNicImage() != null)
          nurse.setNicImage(request.getNicImage());

        // Category-based department flow
        String category = request.getNurseCategory() != null ? request.getNurseCategory() : request.getNurseType();
        nurse.setNurseType(category);
        nurse.setNurseCategory(category);
        nurse.setDepartmentType(request.getDepartmentType());
        nurse.setDepartmentId(request.getDepartmentId());
        nurse.setDepartmentName(request.getDepartmentName());
        nurse.setWardNumber(null); // ward must be null during registration

        newId = generateNextAvailableId("HMS-NUR-", nurseRepository.findAllNurseIds());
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
        pharmacist.setLicenseNumber(validationService.sanitizeLicenseNumber(request.getLicenseNumber()));
        if (request.getProfilePic() != null)
          pharmacist.setProfilePic(request.getProfilePic());
        if (request.getNicImage() != null)
          pharmacist.setNicImage(request.getNicImage());
        newId = generateNextAvailableId("HMS-PHR-", pharmacistRepository.findAllPharmacistIds());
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
        if (request.getProfilePic() != null)
          labTech.setProfilePic(request.getProfilePic());
        if (request.getNicImage() != null)
          labTech.setNicImage(request.getNicImage());
        newId = generateNextAvailableId("HMS-LAB-", labTechnicianRepository.findAllLabTechIds());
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
        if (request.getProfilePic() != null)
          receptionist.setProfilePic(request.getProfilePic());
        if (request.getNicImage() != null)
          receptionist.setNicImage(request.getNicImage());

        newId = generateNextAvailableId("HMS-REC-", receptionistRepository.findAllReceptionistIds());
        receptionist.setReceptionistId(newId);
        receptionistRepository.save(receptionist);
        break;

      default:
        throw new IllegalArgumentException("Invalid user role: " + role);
    }

    // Generate secure random password
    String rawPassword = generateRandomPassword();

    // Create global login account
    createGlobalUserAccount(newId, rawPassword, role, request.getName());

    // Send welcome email asynchronously
    sendWelcomeEmailAsync(request.getEmail(), request.getName(), newId, rawPassword);

    Map<String, Object> response = new HashMap<>();
    response.put("message", role + " registered successfully. Credentials sent to email.");
    response.put("generatedId", newId);
    return response;
  }

  // Generate next available sequential custom ID without collisions
  private String generateNextAvailableId(String prefix, List<String> existingIds) {
    int max = 0;
    Set<String> set = new HashSet<>();
    if (existingIds != null) {
      for (String id : existingIds) {
        if (id != null && id.startsWith(prefix)) {
          set.add(id.trim());
          try {
            int num = Integer.parseInt(id.substring(prefix.length()).trim());
            if (num > max) max = num;
          } catch (Exception ignored) {}
        }
      }
    }
    int candidateNum = max + 1;
    String candidate = prefix + String.format("%03d", candidateNum);
    while (set.contains(candidate) || (userRepository != null && userRepository.findByUsername(candidate).isPresent())) {
      candidateNum++;
      candidate = prefix + String.format("%03d", candidateNum);
    }
    return candidate;
  }

  // Generate next sequential custom ID (legacy fallback)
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

  // Generate secure random base64 password
  private String generateRandomPassword() {
    SecureRandom random = new SecureRandom();
    byte[] bytes = new byte[6]; // 6 bytes = 8 base64 chars
    random.nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }

  // Save user credentials for login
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

  // Retrieve profile data based on role
  public Map<String, Object> getUserProfile(Long id, String role) {
    Map<String, Object> profile = new HashMap<>();

    switch (role) {
      case "Doctor":
        Doctor doctor = doctorRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));
        profile.put("id", doctor.getId());
        profile.put("doctorId", doctor.getDoctorId());
        profile.put("name", doctor.getName());
        profile.put("email", doctor.getEmail());
        profile.put("phone", doctor.getPhone());
        profile.put("phoneCode", doctor.getPhoneCode());
        profile.put("dob", doctor.getDob());
        profile.put("nic", doctor.getNic());
        profile.put("status", doctor.getStatus());
        profile.put("specialization", doctor.getSpecialization());
        profile.put("licenseNumber", doctor.getLicenseNumber());
        profile.put("profilePic", doctor.getProfilePic());
        profile.put("nicImage", doctor.getNicImage());
        profile.put("createdAt", doctor.getCreatedAt());
        profile.put("joinedYear",
            doctor.getCreatedAt() != null ? String.valueOf(doctor.getCreatedAt().getYear()) : null);
        break;

      case "Nurse":
        Nurse nurse = nurseRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Nurse not found"));
        profile.put("id", nurse.getId());
        profile.put("nurseId", nurse.getNurseId());
        profile.put("name", nurse.getName());
        profile.put("email", nurse.getEmail());
        profile.put("phone", nurse.getPhone());
        profile.put("phoneCode", nurse.getPhoneCode());
        profile.put("dob", nurse.getDob());
        profile.put("nic", nurse.getNic());
        profile.put("status", nurse.getStatus());
        profile.put("wardNumber", nurse.getWardNumber()); // Added ward
        profile.put("nurseType", nurse.getNurseType() != null ? nurse.getNurseType() : "Normal Nurse");
        profile.put("nurseCategory", nurse.getNurseCategory());
        profile.put("departmentType", nurse.getDepartmentType());
        profile.put("departmentId", nurse.getDepartmentId());
        profile.put("departmentName", nurse.getDepartmentName());
        profile.put("profilePic", nurse.getProfilePic());
        profile.put("nicImage", nurse.getNicImage());
        profile.put("createdAt", nurse.getCreatedAt());
        profile.put("joinedYear", nurse.getCreatedAt() != null ? String.valueOf(nurse.getCreatedAt().getYear()) : null);
        break;

      case "Pharmacist":
        Pharmacist pharmacist = pharmacistRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Pharmacist not found"));
        profile.put("id", pharmacist.getId());
        profile.put("pharmacistId", pharmacist.getPharmacistId());
        profile.put("name", pharmacist.getName());
        profile.put("email", pharmacist.getEmail());
        profile.put("phone", pharmacist.getPhone());
        profile.put("phoneCode", pharmacist.getPhoneCode());
        profile.put("dob", pharmacist.getDob());
        profile.put("nic", pharmacist.getNic());
        profile.put("status", pharmacist.getStatus());
        profile.put("licenseNumber", pharmacist.getLicenseNumber());
        profile.put("profilePic", pharmacist.getProfilePic());
        profile.put("nicImage", pharmacist.getNicImage());
        profile.put("createdAt", pharmacist.getCreatedAt());
        profile.put("joinedYear",
            pharmacist.getCreatedAt() != null ? String.valueOf(pharmacist.getCreatedAt().getYear()) : null);
        break;

      case "Lab Technician":
        LabTechnician labTech = labTechnicianRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Lab Technician not found"));
        profile.put("id", labTech.getId());
        profile.put("labTechId", labTech.getLabTechId());
        profile.put("name", labTech.getName());
        profile.put("email", labTech.getEmail());
        profile.put("phone", labTech.getPhone());
        profile.put("phoneCode", labTech.getPhoneCode());
        profile.put("dob", labTech.getDob());
        profile.put("nic", labTech.getNic());
        profile.put("status", labTech.getStatus());
        profile.put("assignedLab", labTech.getAssignedLab());
        profile.put("profilePic", labTech.getProfilePic());
        profile.put("nicImage", labTech.getNicImage());
        profile.put("createdAt", labTech.getCreatedAt());
        profile.put("joinedYear",
            labTech.getCreatedAt() != null ? String.valueOf(labTech.getCreatedAt().getYear()) : null);
        break;

      case "Receptionist":
        Receptionist receptionist = receptionistRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Receptionist not found"));
        profile.put("id", receptionist.getId());
        profile.put("receptionistId", receptionist.getReceptionistId());
        profile.put("name", receptionist.getName());
        profile.put("email", receptionist.getEmail());
        profile.put("phone", receptionist.getPhone());
        profile.put("phoneCode", receptionist.getPhoneCode());
        profile.put("dob", receptionist.getDob());
        profile.put("nic", receptionist.getNic());
        profile.put("status", receptionist.getStatus());
        profile.put("profilePic", receptionist.getProfilePic());
        profile.put("nicImage", receptionist.getNicImage());
        profile.put("createdAt", receptionist.getCreatedAt());
        profile.put("joinedYear",
            receptionist.getCreatedAt() != null ? String.valueOf(receptionist.getCreatedAt().getYear()) : null);
        break;

      default:
        throw new IllegalArgumentException("Invalid role specified.");
    }

    // Compute dynamic MFA state
    boolean mfaEnabled = false;
    String staffId = "";

    if (role.equals("Doctor"))
      staffId = (String) profile.get("doctorId");
    else if (role.equals("Nurse"))
      staffId = (String) profile.get("nurseId");
    else if (role.equals("Pharmacist"))
      staffId = (String) profile.get("pharmacistId");
    else if (role.equals("Lab Technician"))
      staffId = (String) profile.get("labTechId");
    else if (role.equals("Receptionist"))
      staffId = (String) profile.get("receptionistId");

    if (staffId != null && !staffId.isEmpty()) {
      java.util.Optional<com.hms.Backend.login.model.User> optUser = userRepository.findByUsername(staffId);
      if (optUser.isPresent()) {
        com.hms.Backend.login.model.User u = optUser.get();

        // Add lastLogin to profile
        profile.put("lastLogin", u.getLastLoginAt());

        boolean globalMfa = false;
        try {
          com.hms.Backend.admin.model.PasswordPolicy policy = passwordPolicyRepository.findAll().stream()
              .filter(com.hms.Backend.admin.model.PasswordPolicy::isActive)
              .findFirst()
              .orElse(null);

          if (policy != null && policy.isMfaEnabledGlobally()) {
            if (policy.getMfaEnforcedRoles() != null && policy.getMfaEnforcedRoles().contains(u.getRole())) {
              globalMfa = true;
            }
          }
        } catch (Exception e) {
          // Ignore
        }

        // True if globally enforced and not exempt, OR individually enabled
        mfaEnabled = u.isMfaEnabled() || (globalMfa && !u.isMfaExempt());
      }
    }

    profile.put("mfaEnabled", mfaEnabled);
    profile.put("emailVerified", true);

    return profile;
  }

  // Update profile fields and sync with login account
  public Map<String, Object> updateUserProfile(Long id, UserProfileUpdateRequest request) {
    String role = request.getRole();
    String staffId = "";

    // Fetch the current profile to get the original email
    Map<String, Object> currentProfile = getUserProfile(id, role);
    String oldEmail = currentProfile != null ? (String) currentProfile.get("email") : null;

    switch (role) {
      case "Doctor":
        Doctor doctor = doctorRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));
        if (request.getName() != null)
          doctor.setName(request.getName());
        if (request.getEmail() != null)
          doctor.setEmail(request.getEmail());
        if (request.getPhone() != null)
          doctor.setPhone(request.getPhone());
        if (request.getPhoneCode() != null)
          doctor.setPhoneCode(request.getPhoneCode());
        if (request.getProfilePic() != null)
          doctor.setProfilePic(request.getProfilePic());
        if (request.getNicImage() != null)
          doctor.setNicImage(request.getNicImage());
        staffId = doctor.getDoctorId();
        doctorRepository.save(doctor);
        break;

      case "Nurse":
        Nurse nurse = nurseRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Nurse not found"));
        if (request.getName() != null)
          nurse.setName(request.getName());
        if (request.getEmail() != null)
          nurse.setEmail(request.getEmail());
        if (request.getPhone() != null)
          nurse.setPhone(request.getPhone());
        if (request.getPhoneCode() != null)
          nurse.setPhoneCode(request.getPhoneCode());
        if (request.getProfilePic() != null)
          nurse.setProfilePic(request.getProfilePic());
        if (request.getWardNumber() != null)
          nurse.setWardNumber(request.getWardNumber());
        if (request.getNurseType() != null) {
          nurse.setNurseType(request.getNurseType());
          nurse.setNurseCategory(request.getNurseType());
        }
        if (request.getNurseCategory() != null) {
          nurse.setNurseCategory(request.getNurseCategory());
          nurse.setNurseType(request.getNurseCategory());
        }
        if (request.getDepartmentType() != null)
          nurse.setDepartmentType(request.getDepartmentType());
        if (request.getDepartmentId() != null)
          nurse.setDepartmentId(request.getDepartmentId());
        if (request.getDepartmentName() != null)
          nurse.setDepartmentName(request.getDepartmentName());
        if (request.getNicImage() != null)
          nurse.setNicImage(request.getNicImage());
        staffId = nurse.getNurseId();
        nurseRepository.save(nurse);
        break;

      case "Pharmacist":
        Pharmacist pharmacist = pharmacistRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Pharmacist not found"));
        if (request.getName() != null)
          pharmacist.setName(request.getName());
        if (request.getEmail() != null)
          pharmacist.setEmail(request.getEmail());
        if (request.getPhone() != null)
          pharmacist.setPhone(request.getPhone());
        if (request.getPhoneCode() != null)
          pharmacist.setPhoneCode(request.getPhoneCode());
        if (request.getProfilePic() != null)
          pharmacist.setProfilePic(request.getProfilePic());
        if (request.getNicImage() != null)
          pharmacist.setNicImage(request.getNicImage());
        staffId = pharmacist.getPharmacistId();
        pharmacistRepository.save(pharmacist);
        break;

      case "Lab Technician":
        LabTechnician labTech = labTechnicianRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Lab Technician not found"));
        if (request.getName() != null)
          labTech.setName(request.getName());
        if (request.getEmail() != null)
          labTech.setEmail(request.getEmail());
        if (request.getPhone() != null)
          labTech.setPhone(request.getPhone());
        if (request.getPhoneCode() != null)
          labTech.setPhoneCode(request.getPhoneCode());
        if (request.getProfilePic() != null)
          labTech.setProfilePic(request.getProfilePic());
        if (request.getAssignedLab() != null)
          labTech.setAssignedLab(request.getAssignedLab());
        if (request.getNicImage() != null)
          labTech.setNicImage(request.getNicImage());
        staffId = labTech.getLabTechId();
        labTechnicianRepository.save(labTech);
        break;

      case "Receptionist":
        Receptionist receptionist = receptionistRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Receptionist not found"));
        if (request.getName() != null)
          receptionist.setName(request.getName());
        if (request.getEmail() != null)
          receptionist.setEmail(request.getEmail());
        if (request.getPhone() != null)
          receptionist.setPhone(request.getPhone());
        if (request.getPhoneCode() != null)
          receptionist.setPhoneCode(request.getPhoneCode());
        if (request.getProfilePic() != null)
          receptionist.setProfilePic(request.getProfilePic());
        if (request.getNicImage() != null)
          receptionist.setNicImage(request.getNicImage());
        staffId = receptionist.getReceptionistId();
        receptionistRepository.save(receptionist);
        break;

      default:
        throw new IllegalArgumentException("Invalid role specified.");
    }

    // Sync with User table for login
    if (staffId != null && !staffId.isEmpty()) {
      userRepository.findByUsername(staffId).ifPresent(user -> {
        if (request.getName() != null)
          user.setFullName(request.getName());
        userRepository.save(user);
      });
    }

    Map<String, Object> result = new HashMap<>();
    result.put("message", "Profile updated successfully for " + role);
    result.put("staffId", staffId);

    // Check if email changed and send alert to old email
    if (request.getEmail() != null && oldEmail != null && !request.getEmail().equals(oldEmail)) {
      sendEmailChangeAlert(oldEmail, request.getEmail(), role);
    }

    return result;
  }

  public Map<String, Object> updateUserStatus(Long id, String role, String status) {
    if ("Deactivated".equals(status)) {
      String staffId = resolveStaffId(id, role);
      java.time.LocalDate today = java.time.LocalDate.now();

      // General check: Any upcoming duty shifts for any role
      long upcomingShifts = adminDutyShiftAssignmentRepository
          .findByStaffIdAndDutyDateAfter(staffId, today.minusDays(1)).stream()
          .filter(shift -> shift.getDutyDate().compareTo(today) >= 0)
          .count();

      if (upcomingShifts > 0) {
        throw new IllegalArgumentException("Pending tasks: " + role + " has " + upcomingShifts
            + " upcoming duty assignments. Please reassign them in the Duty Schedule before deactivating.");
      }

      // Role-specific checks
      if ("Doctor".equals(role)) {
        Doctor doctor = doctorRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));
        String todayStr = today.toString();
        long pendingAppointments = patientAppointmentRepository.findByDoctorName(doctor.getName()).stream()
            .filter(appt -> appt.getAppointmentDate().compareTo(todayStr) >= 0 && !appt.getStatus().equals("Cancelled")
                && !appt.getStatus().equals("Completed"))
            .count();
        if (pendingAppointments > 0) {
          throw new IllegalArgumentException("Pending tasks: Doctor has " + pendingAppointments
              + " upcoming appointments. Please reassign them before deactivating.");
        }
      }
    }

    String staffId = "";

    switch (role) {
      case "Doctor":
        Doctor doctor = doctorRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));
        doctor.setStatus(status);
        staffId = doctor.getDoctorId();
        doctorRepository.save(doctor);
        break;
      case "Nurse":
        Nurse nurse = nurseRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Nurse not found"));
        nurse.setStatus(status);
        staffId = nurse.getNurseId();
        nurseRepository.save(nurse);
        break;
      case "Pharmacist":
        Pharmacist pharmacist = pharmacistRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Pharmacist not found"));
        pharmacist.setStatus(status);
        staffId = pharmacist.getPharmacistId();
        pharmacistRepository.save(pharmacist);
        break;
      case "Lab Technician":
        LabTechnician labTech = labTechnicianRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Lab Technician not found"));
        labTech.setStatus(status);
        staffId = labTech.getLabTechId();
        labTechnicianRepository.save(labTech);
        break;
      case "Receptionist":
        Receptionist receptionist = receptionistRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Receptionist not found"));
        receptionist.setStatus(status);
        staffId = receptionist.getReceptionistId();
        receptionistRepository.save(receptionist);
        break;
      default:
        throw new IllegalArgumentException("Invalid role specified.");
    }

    // Sync with User table for login
    if (staffId != null && !staffId.isEmpty()) {
      userRepository.findByUsername(staffId).ifPresent(user -> {
        user.setEnabled(!"Inactive".equalsIgnoreCase(status) && !"Deactivated".equalsIgnoreCase(status));
        userRepository.save(user);
      });
    }

    Map<String, Object> result = new HashMap<>();
    result.put("message", "User status updated to " + status);
    result.put("staffId", staffId);
    return result;
  }

  private void sendEmailChangeAlert(String oldEmail, String newEmail, String role) {
    try {
      String htmlBody = """
          <!DOCTYPE html>
          <html>
          <head><meta charset="UTF-8"></head>
          <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
            <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 0;">
              <tr><td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.07);">
                  <!-- Header -->
                  <tr>
                    <td style="background:linear-gradient(135deg,#061E8A 0%%,#0a2fa0 100%%);padding:32px 40px;text-align:center;">
                      <img src="%s" alt="Healing Nest Care Logo" style="width: 80px; height: auto; margin-bottom: 12px; background: white; padding: 8px; border-radius: 12px;" />
                      <h1 style="color:#ffffff;margin:0;font-size:22px;font-weight:700;letter-spacing:-0.5px;">Healing Nest Care</h1>
                      <p style="color:rgba(255,255,255,0.7);margin:6px 0 0;font-size:13px;">Hospital Management System</p>
                    </td>
                  </tr>
                  <!-- Body -->
                  <tr>
                    <td style="padding:40px;">
                      <h2 style="color:#0f172a;font-size:20px;margin:0 0 8px;">Security Alert</h2>
                      <p style="color:#64748b;font-size:15px;margin:0 0 20px;">Hello,</p>
                      <p style="color:#475569;font-size:15px;line-height:1.7;margin:0 0 32px;">
                        This is an automated security alert. Your account email address for the %s portal was recently changed to: <strong style="color:#0f172a;">%s</strong> by an Administrator.
                        <br><br>
                        If you requested this change, no further action is needed.
                        <br>
                        If you did NOT request this change, please contact your IT administrator immediately as your account may be compromised.
                      </p>
                    </td>
                  </tr>
                  <!-- Footer -->
                  <tr>
                    <td style="background:#f8fafc;padding:20px 40px;border-top:1px solid #e2e8f0;text-align:center;">
                      <p style="color:#94a3b8;font-size:12px;margin:0;">&copy; 2026 Healing Nest Care. All rights reserved.</p>
                    </td>
                  </tr>
                </table>
              </td></tr>
            </table>
          </body>
          </html>
          """
          .formatted(com.hms.Backend.util.EmailLogoUtil.getLogoDataUri(), role, newEmail);

      MimeMessage message = mailSender.createMimeMessage();
      MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
      helper.setFrom(fromEmail, "Healing Nest Care");
      helper.setTo(oldEmail);
      helper.setSubject("Security Alert: Your Email Address Was Changed");
      helper.setText(htmlBody, true);

      // Embed the logo inline
      try {
        helper.addInline("logoImage", new org.springframework.core.io.ClassPathResource("static/healing_nest_logo.png"));
      } catch (Exception ignored) {}

      mailSender.send(message);
    } catch (Exception e) {
      System.err.println("Failed to send security alert to old email: " + e.getMessage());
    }
  }

  // Fire asynchronous welcome email
  private void sendWelcomeEmailAsync(String email, String fullName, String username, String rawPassword) {
    // Fire and forget using a new thread so it doesn't block the UI
    new Thread(() -> {
      try {
        String htmlBody = """
            <!DOCTYPE html>
            <html>
            <head><meta charset="UTF-8"></head>
            <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 0;">
                <tr><td align="center">
                  <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.07);">
                    <!-- Header -->
                    <tr>
                      <td style="background:linear-gradient(135deg,#061E8A 0%%,#0a2fa0 100%%);padding:32px 40px;text-align:center;">
                        <img src="%s" alt="Healing Nest Care Logo" style="width: 80px; height: auto; margin-bottom: 12px; background: white; padding: 8px; border-radius: 12px;" />
                        <h1 style="color:#ffffff;margin:0;font-size:22px;font-weight:700;letter-spacing:-0.5px;">Healing Nest Care</h1>
                        <p style="color:rgba(255,255,255,0.7);margin:6px 0 0;font-size:13px;">Hospital Management System</p>
                      </td>
                    </tr>
                    <!-- Body -->
                    <tr>
                      <td style="padding:40px;">
                        <h2 style="color:#0f172a;font-size:20px;margin:0 0 8px;">Welcome to Healing Nest Care!</h2>
                        <p style="color:#64748b;font-size:15px;margin:0 0 20px;">Dear %s,</p>
                        <p style="color:#475569;font-size:15px;line-height:1.7;margin:0 0 32px;">
                          An administrator has created your staff account for the Hospital Management System.
                          <br><br>
                          Your login details are:
                          <br>
                          Username: <strong style="color:#0f172a;">%s</strong>
                          <br>
                          Password: <strong style="color:#0f172a;">%s</strong>
                          <br><br>
                          Please log in and change your password as soon as possible.
                        </p>
                      </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                      <td style="background:#f8fafc;padding:20px 40px;border-top:1px solid #e2e8f0;text-align:center;">
                        <p style="color:#94a3b8;font-size:12px;margin:0;">&copy; 2026 Healing Nest Care. All rights reserved.</p>
                      </td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """
            .formatted(com.hms.Backend.util.EmailLogoUtil.getLogoDataUri(), fullName, username, rawPassword);

        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
        helper.setFrom(fromEmail, "Healing Nest Care");
        helper.setTo(email);
        helper.setSubject("Welcome to HMS - Your Login Credentials");
        helper.setText(htmlBody, true);

        // Embed the logo inline
        try {
          helper.addInline("logoImage",
              new org.springframework.core.io.ClassPathResource("static/healing_nest_logo.png"));
        } catch (Exception ignored) {}

        mailSender.send(message);
        System.out.println("Welcome email sent to " + email);
      } catch (Exception e) {
        System.err.println("Failed to send welcome email to " + email + ": " + e.getMessage());
      }
    }).start();
  }
}
