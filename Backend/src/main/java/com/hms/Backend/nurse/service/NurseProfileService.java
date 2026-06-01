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
}
