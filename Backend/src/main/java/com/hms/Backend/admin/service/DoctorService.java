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

  private static final List<String> DEFAULT_SPECIALIZATIONS = List.of(
      "General Medicine", "Cardiology", "Neurology", "Pediatrics",
      "Orthopedics", "Dermatology", "Oncology", "Psychiatry", "General Surgeon"
  );

  public List<String> getSpecializations() {
    List<String> existing = doctorRepository.findDistinctSpecializations();
    
    // Combine defaults with existing, using a set for uniqueness
    java.util.Set<String> specs = new java.util.TreeSet<>(String.CASE_INSENSITIVE_ORDER);
    specs.addAll(DEFAULT_SPECIALIZATIONS);
    specs.addAll(existing);
    
    specs.removeIf(s -> s != null && (
        s.equalsIgnoreCase("General Medicine") ||
        s.equalsIgnoreCase("General Surgeon") ||
        s.toLowerCase().contains("general medicine") ||
        s.toLowerCase().contains("general surgeon")
    ));

    return new java.util.ArrayList<>(specs);
  }

  // Get all doctors or search by name/id
  public List<DoctorDto> getAllDoctors(String search) {
    List<Doctor> doctors;

    if (search != null && !search.isBlank()) {
      // Filter by name or doctorId
      doctors = doctorRepository
          .findByNameContainingIgnoreCaseOrDoctorIdContainingIgnoreCase(search, search);
    } else {
      // Return all doctors if no search query
      doctors = doctorRepository.findAll();
    }

    // Convert entities to DTOs
    return doctors.stream()
        .map(this::toDto)
        .collect(Collectors.toList());
  }

  public DoctorDto getDoctorById(Long id) {
    Doctor doctor = doctorRepository.findById(id)
        .orElseThrow(() -> new RuntimeException("Doctor not found with id: " + id));
    return toDto(doctor);
  }

  // Add a new doctor
  public DoctorDto addDoctor(DoctorDto dto) {
    Doctor doctor = new Doctor();
    doctor.setName(dto.getName());
    doctor.setDoctorId(dto.getDoctorId());
    doctor.setSpecialization(dto.getSpecialization());
    doctor.setPhone(dto.getPhone());
    doctor.setNic(dto.getNic());
    doctor.setEmail(dto.getEmail());
    doctor.setQualifications(dto.getQualifications());
    doctor.setBio(dto.getBio());
    doctor.setProfilePic(dto.getProfilePic());
    doctor.setScheduleGuidelines(dto.getScheduleGuidelines());
    doctor.setStatus(dto.getStatus() != null ? dto.getStatus() : "Available");

    Doctor saved = doctorRepository.save(doctor); // Save to database
    return toDto(saved);
  }

  // Update an existing doctor
  public DoctorDto updateDoctor(Long id, DoctorDto dto) {
    // Find doctor by ID or throw error
    Doctor doctor = doctorRepository.findById(id)
        .orElseThrow(() -> new RuntimeException("Doctor not found with id: " + id));

    // Update the fields
    doctor.setName(dto.getName());
    doctor.setDoctorId(dto.getDoctorId());
    doctor.setSpecialization(dto.getSpecialization());
    doctor.setPhone(dto.getPhone());
    doctor.setNic(dto.getNic());
    doctor.setEmail(dto.getEmail());
    doctor.setQualifications(dto.getQualifications());
    doctor.setBio(dto.getBio());
    doctor.setProfilePic(dto.getProfilePic());
    doctor.setScheduleGuidelines(dto.getScheduleGuidelines());
    doctor.setStatus(dto.getStatus());

    Doctor updated = doctorRepository.save(doctor); // Update in database
    return toDto(updated);
  }

  // Delete a doctor by ID
  public void deleteDoctor(Long id) {
    if (!doctorRepository.existsById(id)) {
      throw new RuntimeException("Doctor not found with id: " + id);
    }
    doctorRepository.deleteById(id); // Remove from database
  }

  // Map Doctor entity to DTO
  private DoctorDto toDto(Doctor doctor) {
    DoctorDto dto = new DoctorDto();
    dto.setId(doctor.getId());
    dto.setName(doctor.getName());
    dto.setDoctorId(doctor.getDoctorId());
    dto.setSpecialization(doctor.getSpecialization());
    dto.setPhone(doctor.getPhone());
    dto.setNic(doctor.getNic());
    dto.setEmail(doctor.getEmail());
    dto.setQualifications(doctor.getQualifications());
    dto.setBio(doctor.getBio());
    dto.setProfilePic(doctor.getProfilePic());
    dto.setScheduleGuidelines(doctor.getScheduleGuidelines());
    dto.setStatus(doctor.getStatus());
    return dto;
  }
}
