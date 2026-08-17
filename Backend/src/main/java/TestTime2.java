import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

public class TestTime2 {
    public static void main(String[] args) {
        System.out.println("Result 2: " + isTimeBetween(LocalTime.of(12, 1), "12:00 AM", "12:00 PM"));
    }

    private static boolean isTimeBetween(LocalTime currentTime, String startTimeStr, String endTimeStr) {
        try {
            DateTimeFormatter formatter = DateTimeFormatter.ofPattern("h:mm a");
            LocalTime start = LocalTime.parse(startTimeStr, formatter);
            LocalTime end = LocalTime.parse(endTimeStr, formatter);
            System.out.println("Start: " + start + ", End: " + end);
            
            if (start.isBefore(end)) {
                return !currentTime.isBefore(start) && !currentTime.isAfter(end);
            } else {
                return !currentTime.isBefore(start) || !currentTime.isAfter(end);
            }
        } catch (Exception e) {
            System.out.println("Error: " + e.getMessage());
            return true;
        }
    }
}
