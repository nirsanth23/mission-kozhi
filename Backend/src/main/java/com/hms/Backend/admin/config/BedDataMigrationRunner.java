package com.hms.Backend.admin.config;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.repository.WardRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

@Component
public class BedDataMigrationRunner implements CommandLineRunner {

    @Autowired
    private BedRepository bedRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private WardRepository wardRepository;

    @Override
    public void run(String... args) throws Exception {
        List<Bed> beds = bedRepository.findAll();
        int updatedCount = 0;
        
        for (Bed bed : beds) {
            String originalDept = bed.getDepartment();
            String originalDeptCat = bed.getDepartmentCategory();
            
            String assignedDept = "Unassigned";
            String assignedCategory = "Unassigned";
            Department matchedDepartment = null;

            // 1. Try to fetch strictly by bed's departmentId
            if (bed.getDepartmentId() != null) {
                Optional<Department> deptOpt = departmentRepository.findById(bed.getDepartmentId());
                if (deptOpt.isPresent()) {
                    matchedDepartment = deptOpt.get();
                }
            }

            // 2. Try to fetch by bed's wardId/wardUnit if departmentId didn't work
            if (matchedDepartment == null) {
                Ward matchedWard = null;
                if (bed.getWardId() != null) {
                    Optional<Ward> wardOpt = wardRepository.findById(bed.getWardId());
                    if (wardOpt.isPresent()) {
                        matchedWard = wardOpt.get();
                    }
                }
                if (matchedWard == null && bed.getWardUnit() != null && !bed.getWardUnit().trim().isEmpty()) {
                    Optional<Ward> wardOpt = wardRepository.findByNameIgnoreCase(bed.getWardUnit().trim());
                    if (wardOpt.isPresent()) {
                        matchedWard = wardOpt.get();
                    }
                }
                
                if (matchedWard != null && matchedWard.getDepartmentId() != null) {
                    Optional<Department> dOpt = departmentRepository.findById(matchedWard.getDepartmentId());
                    if (dOpt.isPresent()) {
                        matchedDepartment = dOpt.get();
                    }
                }
            }

            // Extract name and type from matched Department
            if (matchedDepartment != null) {
                assignedDept = matchedDepartment.getName();
                assignedCategory = matchedDepartment.getType();
            }
            
            
            
            boolean changed = false;
            if (originalDept == null || !originalDept.equals(assignedDept)) {
                bed.setDepartment(assignedDept);
                changed = true;
            }
            if (originalDeptCat == null || !originalDeptCat.equals(assignedCategory)) {
                bed.setDepartmentCategory(assignedCategory);
                changed = true;
            }
            
            if (changed) {
                bedRepository.save(bed);
                updatedCount++;
            }
        }
        
        if (updatedCount > 0) {
            System.out.println("==================================================");
            System.out.println("BED DATA MIGRATION: Remapped " + updatedCount + " beds to include actual department AND department category.");
            System.out.println("==================================================");
        }
    }
}
