package com.hms.Backend.util;

public class AppConstants {
    // Staff Types
    public static final String STAFF_TYPE_NURSE = "Nurses";
    public static final String STAFF_TYPE_DOCTOR = "Doctors";
    public static final String STAFF_TYPE_ADMIN = "admin";

    // Statuses
    public static final String STATUS_ACTIVE = "Active";
    public static final String STATUS_COMPLETED = "Completed";
    public static final String STATUS_CANCELLED = "Cancelled";
    public static final String STATUS_DISCHARGED = "DISCHARGED";
    public static final String STATUS_OCCUPIED = "Occupied";
    public static final String STATUS_AVAILABLE = "Available";
    public static final String STATUS_CRITICAL = "Critical";

    // Shift Labels
    public static final String SHIFT_MORNING = "Morning Shift";
    public static final String SHIFT_NIGHT = "Night Shift";
    public static final String SHIFT_GENERAL = "General Shift";
    public static final String SHIFT_DUTY = "Duty";

    // Categories
    public static final String CATEGORY_IPD = "Inpatient (IPD)";
    public static final String CATEGORY_OPD = "Outpatient (OPD)";

    // Room Categories
    public static final String ROOM_CATEGORY_INPATIENT = "Inpatient";
    public static final String ROOM_CATEGORY_DRESSING = "Dressing";
    public static final String ROOM_CATEGORY_INJECTION = "Injection";
    public static final String ROOM_CATEGORY_CONSULTANT = "Consultant";

    // Work Types
    public static final String WORK_TYPE_GENERAL_CARE = "General Care";
    public static final String WORK_TYPE_INCHARGE = "In-charge";

    // Magic Numbers (as descriptive constants)
    public static final int PENDING_VITALS_DIVISOR = 2;
    public static final int RECENT_ALERTS_LIMIT = 5;
    
    private AppConstants() {
        // Private constructor to prevent instantiation
    }
}
