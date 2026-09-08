package com.hms.Backend.admin.util;

/**
 * Compares consultation room numbers written in inconsistent forms.
 *
 * The admin UI prefixes bare room numbers with "Room " before showing or submitting them,
 * and ConsultationRoomController does the same on its way out, but the stored values were
 * never normalised. So a room saved as "101" and a duty assignment saved as "Room 101"
 * are the same physical room yet failed every equals() check -- which is why assigned
 * rooms showed as free and why assigning a doctor silently recorded nothing.
 *
 * Only used for matching; stored values are left exactly as they are.
 */
public final class RoomNumberMatcher {

    private RoomNumberMatcher() {
    }

    /** Strips an optional leading "Room" word and surrounding/duplicate whitespace, case-insensitively. */
    public static String normalize(String roomNumber) {
        if (roomNumber == null) {
            return "";
        }
        return roomNumber.trim()
                .replaceAll("(?i)^room\s*", "")
                .replaceAll("\s+", " ")
                .trim()
                .toLowerCase();
    }

    /** True when both values refer to the same room, ignoring the optional "Room " prefix and casing. */
    public static boolean matches(String a, String b) {
        String na = normalize(a);
        return !na.isEmpty() && na.equals(normalize(b));
    }
}
