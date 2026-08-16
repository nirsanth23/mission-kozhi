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

    @Autowired
    private com.hms.Backend.login.repository.UserRepository userRepository;

    @GetMapping("/debug/{nurseId}")
    public String debugNurse(@PathVariable String nurseId) {
        java.util.Optional<com.hms.Backend.login.model.User> u = userRepository.findByUsername(nurseId);
        if (u.isPresent()) {
            return "Role is: '" + u.get().getRole() + "'";
        }
        return "User not found";
    }
}
