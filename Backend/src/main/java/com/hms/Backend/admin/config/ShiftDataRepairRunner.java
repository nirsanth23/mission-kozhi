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
        List<AdminDutyScheduleShift> allShifts = shiftRepository.findAll();
        boolean changed = false;
        for (AdminDutyScheduleShift shift : allShifts) {
            String label = shift.getShiftLabel() != null ? shift.getShiftLabel().trim() : "";
            boolean isStartMissing = shift.getStartTime() == null || shift.getStartTime().trim().isEmpty();
            boolean isEndMissing = shift.getEndTime() == null || shift.getEndTime().trim().isEmpty();
            
            if (isStartMissing || isEndMissing) {
                if (label.equalsIgnoreCase("Day Shift") || label.equalsIgnoreCase("Morning Shift") || label.toLowerCase().contains("day")) {
                    if (isStartMissing) shift.setStartTime("12:00 AM");
                    if (isEndMissing) shift.setEndTime("12:00 PM");
                    changed = true;
                } else if (label.equalsIgnoreCase("Night Shift") || label.equalsIgnoreCase("Evening Shift") || label.toLowerCase().contains("night")) {
                    if (isStartMissing) shift.setStartTime("12:00 PM");
                    if (isEndMissing) shift.setEndTime("12:00 AM");
                    changed = true;
                } else {
                    if (isStartMissing) shift.setStartTime("12:00 AM");
                    if (isEndMissing) shift.setEndTime("12:00 PM");
                    changed = true;
                }
            }
        }
        if (changed) {
            shiftRepository.saveAll(allShifts);
        }
    }
}
