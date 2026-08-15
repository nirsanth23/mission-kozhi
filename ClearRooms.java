import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;

public class ClearRooms {
    public static void main(String[] args) {
        String url = "jdbc:postgresql://localhost:5432/hms_db";
        String user = "infera";
        String password = "12345678";

        try (Connection conn = DriverManager.getConnection(url, user, password);
             Statement stmt = conn.createStatement()) {

            stmt.executeUpdate("DELETE FROM consultation_rooms");
            stmt.executeUpdate("DELETE FROM beds");
            System.out.println("Successfully cleared all rooms from the database.");

        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
