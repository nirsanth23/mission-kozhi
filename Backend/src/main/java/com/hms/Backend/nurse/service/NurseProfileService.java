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
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        
        // Support for development mock account
        if ("mock-user".equals(username)) {
            Nurse mockNurse = new Nurse();
            mockNurse.setName("Mock Nurse");
            mockNurse.setNurseId("HMS-NUR-MOCK");
            return mockNurse;
        }

        return nurseRepository.findByNurseId(username)
                .orElseThrow(() -> new RuntimeException("Nurse profile not found for user: " + username));
    }
}
