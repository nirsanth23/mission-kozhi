package com.hms.Backend.nurse.util;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.ZoneId;

@Component
public class HospitalClockProvider {
    
    private Clock clock;

    public HospitalClockProvider() {
        // Default to Asia/Colombo
        this.clock = Clock.system(ZoneId.of("Asia/Colombo"));
    }

    public void setClock(Clock clock) {
        this.clock = clock;
    }

    public Clock getClock() {
        return clock;
    }
}
