import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

public class TestTime {
    public static void main(String[] args) {
        System.out.println("Result 1: " + isTimeBetween(LocalTime.of(11, 59), "12:00 AM", "12:00 PM"));
        System.out.println("Result 2: " + isTimeBetween(LocalTime.of(12, 1), "12:00 AM", "12:00 PM"));
        System.out.println("Result 3: " + isTimeBetween(LocalTime.of(23, 59), "12:00 PM", "12:00 AM"));
        System.out.println("Result 4: " + isTimeBetween(LocalTime.of(0, 1), "12:00 PM", "12:00 AM"));
    }

    private static boolean isTimeBetween(LocalTime currentTime, String startTimeStr, String endTimeStr) {
        if (startTimeStr == null || endTimeStr == null || startTimeStr.isEmpty() || endTimeStr.isEmpty()) return true;
        try {
            DateTimeFormatter formatter = DateTimeFormatter.ofPattern("h:mm a");
            String cleanStart = startTimeStr.trim();
            if (cleanStart.startsWith("0")) cleanStart = cleanStart.substring(1);
            String cleanEnd = endTimeStr.trim();
            if (cleanEnd.startsWith("0")) cleanEnd = cleanEnd.substring(1);
            LocalTime start = LocalTime.parse(cleanStart, formatter);
            LocalTime end = LocalTime.parse(cleanEnd, formatter);

            if (start.isBefore(end)) {
                return !currentTime.isBefore(start) && !currentTime.isAfter(end);
            } else {
                return !currentTime.isBefore(start) || !currentTime.isAfter(end);
            }
        } catch (Exception e) {
            return true;
        }
    }
}
