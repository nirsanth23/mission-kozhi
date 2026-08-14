package com.hms.Backend.admin.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestParam;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.AdminSettings;
import com.hms.Backend.admin.repository.AdminSettingsRepository;

@RestController
@RequestMapping("/api/admin/settings")
public class AdminSettingsController {
    @GetMapping("/next-room-number")
    public ResponseEntity<Integer> getNextRoomNumber(@RequestParam(defaultValue = "1") int floor) {
        int maxRoomNum = floor * 100;
        
        List<Integer> bedNumbers = jdbcTemplate.queryForList("SELECT bed_number FROM beds", Integer.class);
        List<String> consultNumbers = jdbcTemplate.queryForList("SELECT room_number FROM consultation_rooms", String.class);
        
        for (Integer num : bedNumbers) {
            if (num != null && num > maxRoomNum && num < (floor + 1) * 100) {
                maxRoomNum = num;
            }
        }
        
        for (String numStr : consultNumbers) {
            if (numStr != null && !numStr.trim().isEmpty()) {
                try {
                    int num = Integer.parseInt(numStr.replaceAll("[^0-9]", ""));
                    if (num > maxRoomNum && num < (floor + 1) * 100) {
                        maxRoomNum = num;
                    }
                } catch (Exception e) {}
            }
        }
        
        return ResponseEntity.ok(maxRoomNum + 1);
    }

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @GetMapping("/clear-all-rooms")
    public ResponseEntity<String> clearAllRooms() {
        jdbcTemplate.execute("DELETE FROM consultation_rooms");
        jdbcTemplate.execute("DELETE FROM beds");
        return ResponseEntity.ok("Cleared all rooms");
    }


    private final AdminSettingsRepository settingsRepository;
    private static final Long SETTINGS_ID = 1L;

    public AdminSettingsController(AdminSettingsRepository settingsRepository) {
        this.settingsRepository = settingsRepository;
    }

    @GetMapping
    public AdminSettings getSettings() {
        return settingsRepository.findById(SETTINGS_ID)
                .orElseGet(() -> settingsRepository.save(new AdminSettings()));
    }

    @PutMapping
    public AdminSettings updateSettings(@RequestBody AdminSettings newSettings) {
        newSettings.setId(SETTINGS_ID);
        return settingsRepository.save(newSettings);
    }
}
