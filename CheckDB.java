import java.sql.*;
import java.util.*;

public class CheckDB {
    public static void main(String[] args) {
        try {
            Connection conn = DriverManager.getConnection("jdbc:postgresql://localhost:5432/hms_db", "infera", "12345678");
            Statement stmt = conn.createStatement();
            
            String nurseId = "HMS-NUR-1786633193356";
            
            // Get today's assigned unit names for this nurse
            List<String> assignedDoctorNames = new ArrayList<>();
            ResultSet rs = stmt.executeQuery("SELECT u.unit_name FROM admin_duty_shift_assignment a JOIN admin_duty_schedule_shift s ON a.shift_id = s.id JOIN admin_duty_schedule_unit u ON s.unit_id = u.id WHERE a.duty_date = current_date AND a.staff_id = '" + nurseId + "'");
            while(rs.next()) {
                String targetName = rs.getString("unit_name");
                String doctorName = targetName;
                if (targetName.contains(" - ")) {
                    doctorName = targetName.substring(0, targetName.indexOf(" - ")).trim();
                }
                if (!doctorName.isEmpty() && !assignedDoctorNames.contains(doctorName)) {
                    assignedDoctorNames.add(doctorName);
                }
            }
            System.out.println("assignedDoctorNames: " + assignedDoctorNames);
            
            // Fetch appointments for today
            rs = stmt.executeQuery("SELECT appointment_id, patient_id, doctor_name FROM appointments WHERE appointment_date = current_date::text");
            List<String> patientIds = new ArrayList<>();
            while(rs.next()) {
                String apptDocRaw = rs.getString("doctor_name");
                String patId = rs.getString("patient_id");
                
                String apptDoc = apptDocRaw.trim().toLowerCase().replace("dr.", "").replace("dr ", "").trim();
                boolean match = assignedDoctorNames.stream().anyMatch(d -> {
                    String assignedDoc = d.trim().toLowerCase().replace("dr.", "").replace("dr ", "").trim();
                    return apptDoc.contains(assignedDoc) || assignedDoc.contains(apptDoc) || apptDoc.equalsIgnoreCase(assignedDoc);
                });
                System.out.println("Comparing apptDoc: '" + apptDoc + "' -> match: " + match);
                if (match) {
                    patientIds.add(patId);
                }
            }
            
            System.out.println("patientIds matched: " + patientIds);

            conn.close();
        } catch(Exception e) {
            e.printStackTrace();
        }
    }
}
