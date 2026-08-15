package com.hms.Backend.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.core.annotation.Order;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.repository.DepartmentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

// @Component  — Disabled: departments are now managed manually by the admin
@RequiredArgsConstructor
@Slf4j
@Order(15)
public class DepartmentSeeder implements CommandLineRunner {

    private final DepartmentRepository departmentRepository;

    @Override
    public void run(String... args) {
        if (departmentRepository.count() == 0) {
            log.info("Seeding default departments matching final categories...");

            saveDept("Nursing Office", "Nursing Administration", "Nursing and clinical administration office.", "active", "Dr. Sarah Jenkins", 2, 5);
            saveDept("Cardiology", "Clinical Department", "Cardiology and cardiovascular diagnostics.", "active", "Dr. Michael Lee", 10, 8);
            saveDept("Neurology", "Clinical Department", "Neurological diagnostics and therapy.", "active", "Dr. James Wilson", 8, 6);
            saveDept("Pediatrics", "Clinical Department", "Child health and therapeutics.", "active", "Dr. Linda Martinez", 8, 7);
            saveDept("Operation Theatre", "Surgical & Theatre Services", "Surgical and operation theatre services.", "active", "Dr. Robert Anderson", 12, 12);
            saveDept("ICU", "Emergency & Critical Care", "Intensive Care Unit and critical care diagnostics.", "active", "Dr. Emily Davis", 6, 15);
            saveDept("Dressing Room", "Dressing & Wound Care Services", "Dressing room and wound care services.", "active", "Dr. David Tennant", 2, 4);
            saveDept("OPD", "Outpatient & Ambulatory Care", "Outpatient services and ambulatory care.", "active", "Dr. Matt Smith", 15, 10);
            saveDept("Laboratory", "Diagnostic Department", "Blood, urine and specimen analyzer diagnostics.", "active", "Dr. Emily Davis", 4, 8);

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
