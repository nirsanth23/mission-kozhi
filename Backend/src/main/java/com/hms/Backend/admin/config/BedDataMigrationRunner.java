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
        // Migration disabled: Bed model has been refactored to use a relational Ward object.
        // Legacy string fields (department, departmentCategory, wardUnit, etc.) are removed.
    }
}
