package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.DoctorDto;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DoctorService {

  private final DoctorRepository doctorRepository;

  // ───── GET ALL / SEARCH ─────────────────────────────────────────────
  public List<DoctorDto> getAllDoctors(String search) {
    List<Doctor> doctors;

    if (search != null && !search.isBlank()) {
      // If the user types something in the search box, filter by name OR doctorId
      doctors = doctorRepository
          .findByNameContainingIgnoreCaseOrDoctorIdContainingIgnoreCase(search, search);
    } else {
      // Otherwise return every doctor in the table
      doctors = doctorRepository.findAll();
    }

    // Convert each Doctor entity → DoctorDto before sending to frontend
    return doctors.stream()
        .map(this::toDto)
        .collect(Collectors.toList());
  }

  // ───── ADD DOCTOR ────────────────────────────────────────────────────
  public DoctorDto addDoctor(DoctorDto dto) {
    Doctor doctor = new Doctor();
    doctor.setName(dto.getName());
    doctor.setDoctorId(dto.getDoctorId());
    doctor.setSpecialization(dto.getSpecialization());
    doctor.setPhone(dto.getPhone());
    doctor.setNic(dto.getNic());
    doctor.setStatus(dto.getStatus() != null ? dto.getStatus() : "Available");

    Doctor saved = doctorRepository.save(doctor); // INSERT into doctors table
    return toDto(saved);
  }

  // ───── UPDATE DOCTOR ─────────────────────────────────────────────────
  public DoctorDto updateDoctor(Long id, DoctorDto dto) {
    // First, find the doctor by ID — throw error if not found
    Doctor doctor = doctorRepository.findById(id)
        .orElseThrow(() -> new RuntimeException("Doctor not found with id: " + id));

    // Update the fields
    doctor.setName(dto.getName());
    doctor.setDoctorId(dto.getDoctorId());
    doctor.setSpecialization(dto.getSpecialization());
    doctor.setPhone(dto.getPhone());
    doctor.setNic(dto.getNic());
    doctor.setStatus(dto.getStatus());

    Doctor updated = doctorRepository.save(doctor); // UPDATE in doctors table
    return toDto(updated);
  }

  // ───── DELETE DOCTOR ─────────────────────────────────────────────────
  public void deleteDoctor(Long id) {
    if (!doctorRepository.existsById(id)) {
      throw new RuntimeException("Doctor not found with id: " + id);
    }
    doctorRepository.deleteById(id); // DELETE from doctors table
  }

  // ───── HELPER — Entity to DTO ─────────────────────────────────────────
  private DoctorDto toDto(Doctor doctor) {
    DoctorDto dto = new DoctorDto();
    dto.setId(doctor.getId());
    dto.setName(doctor.getName());
    dto.setDoctorId(doctor.getDoctorId());
    dto.setSpecialization(doctor.getSpecialization());
    dto.setPhone(doctor.getPhone());
    dto.setNic(doctor.getNic());
    dto.setStatus(doctor.getStatus());
    return dto;
  }
}
