package com.hms.Backend.nurse.controller;

import com.hms.Backend.nurse.service.NurseScheduleService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/nurse/schedule")
public class NursePersonalScheduleController {

    @Autowired
    private NurseScheduleService nurseScheduleService;

    @GetMapping("/today")
    public Map<String, Object> getTodaySchedule(@RequestParam String nurseId) {
        return nurseScheduleService.getTodaySchedule(nurseId);
    }

    @GetMapping("/past")
    public Map<String, Object> getPastSchedule(@RequestParam String nurseId) {
        return nurseScheduleService.getPastSchedule(nurseId);
    }

    @GetMapping("/future")
    public Map<String, Object> getFutureSchedule(@RequestParam String nurseId) {
        return nurseScheduleService.getFutureSchedule(nurseId);
    }
}
