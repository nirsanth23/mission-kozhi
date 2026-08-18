package com.hms.Backend.admin.controller;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.AdminStaffDirectory;
import com.hms.Backend.admin.repository.AdminStaffDirectoryRepository;
import com.hms.Backend.admin.repository.PharmacistRepository;
import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;

@RestController
@RequestMapping("/api/admin/staff-directory")
public class StaffDirectoryController {

    private final AdminStaffDirectoryRepository staffDirectoryRepository;
    private final com.hms.Backend.admin.repository.NurseRepository nurseRepository;
    private final com.hms.Backend.admin.repository.LabTechnicianRepository labTechnicianRepository;
    private final com.hms.Backend.admin.repository.DoctorRepository doctorRepository;
    private final com.hms.Backend.admin.repository.ReceptionistRepository receptionistRepository;
    private final PharmacistRepository pharmacistRepository;
    private final UserRepository userRepository;

    public StaffDirectoryController(
            AdminStaffDirectoryRepository staffDirectoryRepository,
            com.hms.Backend.admin.repository.NurseRepository nurseRepository,
            com.hms.Backend.admin.repository.LabTechnicianRepository labTechnicianRepository,
            com.hms.Backend.admin.repository.DoctorRepository doctorRepository,
            com.hms.Backend.admin.repository.ReceptionistRepository receptionistRepository,
            PharmacistRepository pharmacistRepository,
            UserRepository userRepository) {
        this.staffDirectoryRepository = staffDirectoryRepository;
        this.nurseRepository = nurseRepository;
        this.labTechnicianRepository = labTechnicianRepository;
        this.doctorRepository = doctorRepository;
        this.receptionistRepository = receptionistRepository;
        this.pharmacistRepository = pharmacistRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<?> getDirectory() {
        Map<String, List<Map<String, String>>> grouped = new LinkedHashMap<>();

        // Fetch Real Nurses
        List<Map<String, String>> nurses = nurseRepository.findAll().stream()
                .filter(n -> n.getNurseId() != null)
                .map(n -> {
                    Map<String, String> m = new LinkedHashMap<>();
                    m.put("id", n.getNurseId());
                    m.put("name", n.getName());
                    String dept = n.getDepartmentName();
                    m.put("assignment", (dept != null && !dept.isBlank()) ? dept : (n.getWardNumber() != null ? "Ward " + n.getWardNumber() : null));
                    m.put("nurseType", n.getNurseType());
                    m.put("nurseCategory", n.getNurseCategory());
                    return m;
                })
                .sorted((a, b) -> a.get("id").compareTo(b.get("id")))
                .toList();
        grouped.put("Nurses", nurses);

        // Fetch Real Lab Technicians
        List<Map<String, String>> labTechs = labTechnicianRepository.findAll().stream()
                .filter(lt -> lt.getLabTechId() != null)
                .map(lt -> {
                    Map<String, String> m = new LinkedHashMap<>();
                    m.put("id", lt.getLabTechId());
                    m.put("name", lt.getName());
                    m.put("assignment", lt.getAssignedLab());
                    return m;
                })
                .sorted((a, b) -> a.get("id").compareTo(b.get("id")))
                .toList();
        grouped.put("Lab Technicians", labTechs);

        // Fetch Real Doctors
        List<Map<String, String>> doctors = doctorRepository.findAll().stream()
                .filter(d -> d.getDoctorId() != null)
                .map(d -> {
                    Map<String, String> m = new LinkedHashMap<>();
                    m.put("id", d.getDoctorId());
                    m.put("name", d.getName());
                    m.put("assignment", d.getSpecialization());
                    return m;
                })
                .sorted((a, b) -> a.get("id").compareTo(b.get("id")))
                .toList();
        grouped.put("Doctors", doctors);
        
        // Fetch Real Receptionists
        List<Map<String, String>> receptionists = receptionistRepository.findAll().stream()
                .filter(r -> r.getReceptionistId() != null)
                .map(r -> {
                    Map<String, String> m = new LinkedHashMap<>();
                    m.put("id", r.getReceptionistId());
                    m.put("name", r.getName());
                    m.put("assignment", "Reception");
                    return m;
                })
                .sorted((a, b) -> a.get("id").compareTo(b.get("id")))
                .toList();
        grouped.put("Receptionists", receptionists);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("staffTypes", Arrays.asList("Nurses", "Lab Technicians", "Doctors", "Receptionists"));
        response.put("staffByType", grouped);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/all-users")
    public ResponseEntity<?> getAllUsers() {
        // Build a map of username -> User to merge last login and status info
        Map<String, User> userMap = userRepository.findAll().stream()
                .filter(u -> u.getUsername() != null)
                .collect(Collectors.toMap(User::getUsername, u -> u, (a, b) -> a));

        List<Map<String, Object>> list = new ArrayList<>();

        // Fetch and map Doctors
        doctorRepository.findAll().forEach(d -> {
            if (d.getDoctorId() != null) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", d.getDoctorId());
                m.put("dbId", d.getId());
                m.put("name", d.getName());
                m.put("nic", d.getNic());
                m.put("phone", (d.getPhoneCode() != null ? d.getPhoneCode() + " " : "") + d.getPhone());
                m.put("email", d.getEmail());
                m.put("profilePic", d.getProfilePic());
                m.put("department", d.getSpecialization());
                m.put("role", "Doctor");
                
                User u = userMap.get(d.getDoctorId());
                m.put("lastLogin", u != null ? u.getLastLoginAt() : null);
                m.put("enabled", u == null || u.isEnabled());
                m.put("status", (u == null || u.isEnabled()) ? "Active" : "Inactive");
                m.put("loginId", u != null ? u.getId() : 0L);
                list.add(m);
            }
        });

        // Fetch and map Nurses
        nurseRepository.findAll().forEach(n -> {
            if (n.getNurseId() != null) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", n.getNurseId());
                m.put("dbId", n.getId());
                m.put("name", n.getName());
                m.put("nic", n.getNic());
                m.put("phone", (n.getPhoneCode() != null ? n.getPhoneCode() + " " : "") + n.getPhone());
                m.put("email", n.getEmail());
                m.put("profilePic", n.getProfilePic());
                String dept = n.getDepartmentName();
                m.put("department", (dept != null && !dept.isBlank()) ? dept : (n.getWardNumber() != null ? "Ward " + n.getWardNumber() : "—"));
                m.put("role", "Nurse");
                m.put("nurseType", n.getNurseType());

                User u = userMap.get(n.getNurseId());
                m.put("lastLogin", u != null ? u.getLastLoginAt() : null);
                m.put("enabled", u == null || u.isEnabled());
                m.put("status", (u == null || u.isEnabled()) ? "Active" : "Inactive");
                m.put("loginId", u != null ? u.getId() : 0L);
                list.add(m);
            }
        });

        // Fetch and map Pharmacists
        pharmacistRepository.findAll().forEach(p -> {
            if (p.getPharmacistId() != null) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", p.getPharmacistId());
                m.put("dbId", p.getId());
                m.put("name", p.getName());
                m.put("nic", p.getNic());
                m.put("phone", (p.getPhoneCode() != null ? p.getPhoneCode() + " " : "") + p.getPhone());
                m.put("email", p.getEmail());
                m.put("profilePic", p.getProfilePic());
                m.put("department", "Pharmacy");
                m.put("role", "Pharmacist");

                User u = userMap.get(p.getPharmacistId());
                m.put("lastLogin", u != null ? u.getLastLoginAt() : null);
                m.put("enabled", u == null || u.isEnabled());
                m.put("status", (u == null || u.isEnabled()) ? "Active" : "Inactive");
                m.put("loginId", u != null ? u.getId() : 0L);
                list.add(m);
            }
        });

        // Fetch and map Lab Technicians
        labTechnicianRepository.findAll().forEach(lt -> {
            if (lt.getLabTechId() != null) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", lt.getLabTechId());
                m.put("dbId", lt.getId());
                m.put("name", lt.getName());
                m.put("nic", lt.getNic());
                m.put("phone", (lt.getPhoneCode() != null ? lt.getPhoneCode() + " " : "") + lt.getPhone());
                m.put("email", lt.getEmail());
                m.put("profilePic", lt.getProfilePic());
                m.put("department", lt.getAssignedLab());
                m.put("role", "Lab Technician");

                User u = userMap.get(lt.getLabTechId());
                m.put("lastLogin", u != null ? u.getLastLoginAt() : null);
                m.put("enabled", u == null || u.isEnabled());
                m.put("status", (u == null || u.isEnabled()) ? "Active" : "Inactive");
                m.put("loginId", u != null ? u.getId() : 0L);
                list.add(m);
            }
        });

        // Fetch and map Receptionists
        receptionistRepository.findAll().forEach(r -> {
            if (r.getReceptionistId() != null) {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", r.getReceptionistId());
                m.put("dbId", r.getId());
                m.put("name", r.getName());
                m.put("nic", r.getNic());
                m.put("phone", (r.getPhoneCode() != null ? r.getPhoneCode() + " " : "") + r.getPhone());
                m.put("email", r.getEmail());
                m.put("profilePic", r.getProfilePic());
                m.put("department", "Reception");
                m.put("role", "Receptionist");

                User u = userMap.get(r.getReceptionistId());
                m.put("lastLogin", u != null ? u.getLastLoginAt() : null);
                m.put("enabled", u == null || u.isEnabled());
                m.put("status", (u == null || u.isEnabled()) ? "Active" : "Inactive");
                m.put("loginId", u != null ? u.getId() : 0L);
                list.add(m);
            }
        });

        // Sort by loginId descending (newly registered users at the top)
        list.sort((a, b) -> {
            Long idA = (Long) a.get("loginId");
            Long idB = (Long) b.get("loginId");
            if (idA == null) idA = 0L;
            if (idB == null) idB = 0L;
            return idB.compareTo(idA);
        });

        return ResponseEntity.ok(list);
    }

}

