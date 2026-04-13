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
}
