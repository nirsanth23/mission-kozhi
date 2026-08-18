package com.hms.Backend.admin.config;

import com.hms.Backend.admin.model.AdminDutyScheduleShift;
import com.hms.Backend.admin.model.AdminDutyScheduleUnit;
import com.hms.Backend.admin.model.AdminDutyScheduleWeek;
import com.hms.Backend.admin.repository.AdminDutyScheduleShiftRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class ShiftDataRepairRunner implements CommandLineRunner {

    @Autowired
    private AdminDutyScheduleShiftRepository shiftRepository;

    @Override
    public void run(String... args) {
        // Disabled after repair
    }
}
