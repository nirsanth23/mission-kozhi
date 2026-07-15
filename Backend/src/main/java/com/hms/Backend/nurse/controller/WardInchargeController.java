package com.hms.Backend.nurse.controller;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.NurseRoomAssignmentRepository;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.service.InpatientService;
import com.hms.Backend.receptionist.service.PatientRegistrationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/nurse/ward-incharge")
public class WardInchargeController {

    @Autowired
    private NurseRoomAssignmentRepository assignmentRepository;

    @Autowired
    private BedRepository bedRepository;

    @Autowired
    private PatientRegistrationService patientRegistrationService;

    @Autowired
    private InpatientService inpatientService;

    private String validateAndGetAssignedWard(String nurseId) {
        if (nurseId == null || nurseId.isEmpty()) return null;

        LocalDate today = LocalDate.now();
        List<NurseRoomAssignment> assignments = assignmentRepository.findByNurseIdOnDate(nurseId, today);
        
        // Find if nurse is WARD_INCHARGE_NURSE
        Optional<NurseRoomAssignment> inchargeAssignment = assignments.stream()
            .filter(a -> "In-charge".equalsIgnoreCase(a.getWorkType()))
            .findFirst();

        if (inchargeAssignment.isPresent()) {
            return inchargeAssignment.get().getWardUnit();
        }
        return null;
    }

    @GetMapping("/available-beds")
    public ResponseEntity<?> getAvailableBeds(@RequestParam String nurseId) {
        String assignedWard = validateAndGetAssignedWard(nurseId);
        if (assignedWard == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Denied: Nurse is not an active Ward In-charge today.");
        }

        List<Bed> wardBeds = bedRepository.findByWardUnit(assignedWard);
        List<Bed> availableBeds = wardBeds.stream()
            .filter(b -> "Available".equalsIgnoreCase(b.getStatus()))
            .collect(Collectors.toList());

        if (availableBeds.isEmpty()) {
            // Case-insensitive fallback
            List<Bed> allBeds = bedRepository.findAll();
            availableBeds = allBeds.stream()
                .filter(b -> assignedWard.equalsIgnoreCase(b.getWardUnit()) && "Available".equalsIgnoreCase(b.getStatus()))
                .collect(Collectors.toList());
        }

        return ResponseEntity.ok(availableBeds);
    }

    @PostMapping("/inpatient-registration")
    public ResponseEntity<?> registerInpatient(@RequestBody Map<String, String> payload) {
        String nurseId = payload.get("nurseId");
        String assignedWard = validateAndGetAssignedWard(nurseId);
        
        // Removed direct admission. 
        // Admission workflow is now handled strictly by HEAD_NURSE via doctor requests.
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Denied: Patient admission must be handled by Head Nurse via Doctor Request workflow.");
        /*
        String name = payload.get("name");
        String nic = payload.get("nic");
        String ageStr = payload.get("age");
        String gender = payload.get("gender");
        String mobile = payload.get("mobileNumber");
        String reason = payload.get("reason");
        String bedIdStr = payload.get("bedId");
        String doctorName = payload.get("doctorName"); // Can be null
        String notes = payload.get("notes");

        if (name == null || name.isEmpty() || bedIdStr == null || bedIdStr.isEmpty() || nic == null || nic.isEmpty()) {
            return ResponseEntity.badRequest().body("Name, NIC, and Bed selection are required.");
        }

        // Validate Bed
        Long bedId = Long.parseLong(bedIdStr);
        Optional<Bed> bedOpt = bedRepository.findById(bedId);
        if (!bedOpt.isPresent()) {
            return ResponseEntity.badRequest().body("Invalid bed selected.");
        }

        Bed bed = bedOpt.get();
        if (!assignedWard.equalsIgnoreCase(bed.getWardUnit())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Denied: You can only admit patients to your assigned ward (" + assignedWard + ").");
        }

        if (!"Available".equalsIgnoreCase(bed.getStatus())) {
            return ResponseEntity.badRequest().body("Bed is not available.");
        }

        // 1. Create PatientRegistration
        PatientRegistration registration = new PatientRegistration();
        registration.setNic(nic);
        registration.setName(name);
        try { if(ageStr!=null) registration.setAge(Integer.parseInt(ageStr)); } catch(Exception ignored){}
        registration.setGender(gender);
        registration.setMobileNumber(mobile);
        
        PatientRegistration savedRegistration = patientRegistrationService.registerPatient(registration);

        // 2. Create Inpatient
        Inpatient admission = new Inpatient();
        admission.setPatientId(savedRegistration.getPatientId());
        admission.setPatientName(savedRegistration.getName());
        admission.setDiagnosis(reason + (notes != null ? " - " + notes : ""));
        admission.setWard(bed.getWardUnit());
        admission.setRoom(String.valueOf(bed.getBedNumber()));
        admission.setDoctorName(doctorName);
        admission.setAdmissionDate(LocalDate.now().toString());
        admission.setStatus("ADMITTED");

        Inpatient savedAdmission = inpatientService.saveInpatient(admission); // Also marks bed Occupied

        return ResponseEntity.ok(Map.of(
            "message", "Patient successfully admitted to " + bed.getWardUnit() + " Bed " + bed.getBedNumber(),
            "patientId", savedRegistration.getPatientId(),
            "admissionId", savedAdmission.getId()
        ));
        */
    }
}
