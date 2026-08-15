import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;

public class CheckDB2 {
    public static void main(String[] args) {
        String url = "jdbc:postgresql://localhost:5432/hms_db";
        String user = "infera";
        String password = "12345678";

        try (Connection conn = DriverManager.getConnection(url, user, password);
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery("SELECT id, bed_number, ward_unit, department, department_category FROM beds ORDER BY id DESC LIMIT 5")) {
            
            System.out.println("--- BEDS ---");
            while (rs.next()) {
                System.out.println("ID: " + rs.getString("id") + ", Room: " + rs.getString("bed_number") + ", Dept: " + rs.getString("department") + ", Dept Cat: " + rs.getString("department_category"));
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
