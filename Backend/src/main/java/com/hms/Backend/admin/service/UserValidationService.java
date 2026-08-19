package com.hms.Backend.admin.service;

import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.admin.repository.LabTechnicianRepository;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.admin.repository.PharmacistRepository;
import com.hms.Backend.admin.repository.ReceptionistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserValidationService {

  private final DoctorRepository doctorRepository;
  private final NurseRepository nurseRepository;
  private final PharmacistRepository pharmacistRepository;
  private final LabTechnicianRepository labTechnicianRepository;
  private final ReceptionistRepository receptionistRepository;

  public void validateEmailNotTaken(String email) {
    if (email == null || email.isBlank())
      return;

    if (doctorRepository.existsByEmail(email) ||
        nurseRepository.existsByEmail(email) ||
        pharmacistRepository.existsByEmail(email) ||
        labTechnicianRepository.existsByEmail(email) ||
        receptionistRepository.existsByEmail(email)) {
      throw new IllegalArgumentException("Email address is already in use by another user");
    }
  }

  public void validateNicNotTaken(String nic) {
    if (nic == null || nic.isBlank())
      return;

    if (doctorRepository.existsByNic(nic) ||
        nurseRepository.existsByNic(nic) ||
        pharmacistRepository.existsByNic(nic) ||
        labTechnicianRepository.existsByNic(nic) ||
        receptionistRepository.existsByNic(nic)) {
      throw new IllegalArgumentException("NIC is already registered to another user");
    }
  }

  public void validatePhoneNotTaken(String phone) {
    if (phone == null || phone.isBlank())
      return;

    if (doctorRepository.existsByPhone(phone) ||
        nurseRepository.existsByPhone(phone) ||
        pharmacistRepository.existsByPhone(phone) ||
        labTechnicianRepository.existsByPhone(phone) ||
        receptionistRepository.existsByPhone(phone)) {
      throw new IllegalArgumentException("Phone number is already registered to another user");
    }
  }

  public String sanitizeLicenseNumber(String rawLicense) {
    if (rawLicense == null || rawLicense.isBlank()) {
      return "";
    }
    // Trim whitespace, convert to uppercase, remove internal spaces
    return rawLicense.trim().toUpperCase().replaceAll("\\s+", "");
  }

  public void validateLicenseNumber(String rawLicense, String role) {
    if (!"Doctor".equalsIgnoreCase(role) && !"Pharmacist".equalsIgnoreCase(role)) {
      return;
    }

    String sanitized = sanitizeLicenseNumber(rawLicense);
    if (sanitized.isBlank()) {
      throw new IllegalArgumentException(role + " license number is required");
    }

    if ("Doctor".equalsIgnoreCase(role)) {
      // Regex for Doctor: optional 1-3 letter prefix with optional dash/slash, followed by 3-6 digits
      if (!sanitized.matches("^([A-Z]{1,3}[-/]?)?[0-9]{3,6}$")) {
        throw new IllegalArgumentException("Invalid Doctor license number format. Example: 12345, MD12345, or MD/12345");
      }
    } else if ("Pharmacist".equalsIgnoreCase(role)) {
      // Regex for Pharmacist: optional SLMC/PH/, PH/, PHC-, or standard prefix, followed by 3-6 digits
      if (!sanitized.matches("^(SLMC/PH/|PH/|PHC-|[A-Z]{1,3}[-/]?)?[0-9]{3,6}$")) {
        throw new IllegalArgumentException("Invalid Pharmacist license number format. Example: 4321, PH/4321, or SLMC/PH/4321");
      }
    }

    if (doctorRepository.existsByLicenseNumber(sanitized) ||
        pharmacistRepository.existsByLicenseNumber(sanitized)) {
      throw new IllegalArgumentException("License number '" + sanitized + "' is already registered to another user");
    }
  }
}
