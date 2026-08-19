package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.admin.repository.NurseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class NurseProfileService {

    private final NurseRepository nurseRepository;

    @Transactional(readOnly = true)
    public Nurse getCurrentNurse() {
        String username = null;
        try {
            var auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null) {
                username = auth.getName();
            }
        } catch (Exception e) {
            // No security context available
        }

        // If authenticated with a real nurse ID, look it up
        if (username != null && !"anonymousUser".equals(username) && !"mock-user".equals(username)) {
            var found = nurseRepository.findByNurseId(username);
            if (found.isPresent()) {
                return found.get();
            }
        }

        // Fallback: return first nurse from DB (for development/demo)
        var allNurses = nurseRepository.findAll();
        if (!allNurses.isEmpty()) {
            return allNurses.get(0);
        }

        // Last resort: return a mock nurse
        Nurse mockNurse = new Nurse();
        mockNurse.setName("Nurse (Demo)");
        mockNurse.setNurseId("HMS-NUR-DEMO");
        mockNurse.setEmail("nurse@hospital.com");
        mockNurse.setWardNumber("General");
        mockNurse.setStatus("Active");
        return mockNurse;
    }

    @Transactional
    public Nurse updateProfile(java.util.Map<String, Object> body) {
        Nurse nurse = null;
        
        // 1. Try finding by nurseId in body
        if (body.containsKey("nurseId") && body.get("nurseId") != null && !String.valueOf(body.get("nurseId")).trim().isEmpty()) {
            String nurseId = String.valueOf(body.get("nurseId")).trim();
            var opt = nurseRepository.findByNurseId(nurseId);
            if (opt.isPresent()) nurse = opt.get();
        }
        
        // 2. Try finding by database id if numeric
        if (nurse == null && body.containsKey("id") && body.get("id") != null && !String.valueOf(body.get("id")).trim().isEmpty()) {
            try {
                Long id = Long.valueOf(String.valueOf(body.get("id")).trim());
                var opt = nurseRepository.findById(id);
                if (opt.isPresent()) nurse = opt.get();
            } catch (Exception ignored) {}
        }
        
        // 3. Try finding by authenticated user
        if (nurse == null) {
            nurse = getCurrentNurse();
        }
        
        if (nurse == null) {
            throw new RuntimeException("Nurse not found");
        }
        
        if (body.containsKey("name") && body.get("name") != null) {
            nurse.setName(String.valueOf(body.get("name")));
        }
        if (body.containsKey("phone") && body.get("phone") != null) {
            nurse.setPhone(String.valueOf(body.get("phone")));
        }
        if (body.containsKey("email") && body.get("email") != null) {
            nurse.setEmail(String.valueOf(body.get("email")));
        }
        if (body.containsKey("wardNumber") && body.get("wardNumber") != null) {
            nurse.setWardNumber(String.valueOf(body.get("wardNumber")));
        }
        if (body.containsKey("profilePic") && body.get("profilePic") != null) {
            nurse.setProfilePic(String.valueOf(body.get("profilePic")));
        } else if (body.containsKey("profileImage") && body.get("profileImage") != null) {
            nurse.setProfilePic(String.valueOf(body.get("profileImage")));
        } else if (body.containsKey("imageUrl") && body.get("imageUrl") != null) {
            nurse.setProfilePic(String.valueOf(body.get("imageUrl")));
        }
        
        return nurseRepository.save(nurse);
    }
}
