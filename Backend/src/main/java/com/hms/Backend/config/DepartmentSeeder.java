package com.hms.Backend.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.core.annotation.Order;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.repository.DepartmentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
@Order(15) // Run after base configs, before dependent configs
public class DepartmentSeeder implements CommandLineRunner {

    private final DepartmentRepository departmentRepository;

    @Override
    public void run(String... args) {
        if (departmentRepository.count() == 0) {
            log.info("Seeding default departments according to Figma design mockup...");

            saveDept("Cardiology", "Clinical", "Cardiology and cardiovascular diagnostics.", "active", "Dr. Sarah Jenkins", 10, 8);
            saveDept("Neurology", "Clinical", "Neurological diagnostics and therapy.", "active", "Dr. Michael Lee", 8, 6);
            saveDept("Orthopedics", "Clinical", "Bone and joint care.", "active", "Dr. James Wilson", 12, 10);
            saveDept("Pediatrics", "Clinical", "Child health and therapeutics.", "active", "Dr. Linda Martinez", 8, 7);
            saveDept("General Medicine", "Clinical", "General outpatient and ward care.", "active", "Dr. Robert Anderson", 10, 10);
            saveDept("Laboratory", "Diagnostics", "Blood, urine and specimen analyzer diagnostics.", "active", "Dr. Emily Davis", 4, 8);

            log.info("Seeding departments completed successfully!");
        }
    }

    private void saveDept(String name, String type, String desc, String status, String hod, int docs, int nurses) {
        Department dept = new Department();
        dept.setName(name);
        dept.setType(type);
        dept.setDescription(desc);
        dept.setStatus(status);
        dept.setHodName(hod);
        dept.setTotalDoctors(docs);
        dept.setTotalNurses(nurses);
        dept.setTotalStaff(docs + nurses);
        departmentRepository.save(dept);
    }
}
