package com.hms.Backend.lab.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class DailyVolumeDto {
    private String dayName;     // MONDAY, TUESDAY, etc.
    private String dayLabel;    // M, T, W, T, F, S, S
    private long count;
    
    @JsonProperty("isToday")
    private boolean isToday;
    private double percentage;  // relative percentage for bar height (0-100)
}

