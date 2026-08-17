import java.util.*;

public class TestMatch {
    public static void main(String[] args) {
        String apptDoc = "Dr. sharaaa Doctor";
        String assignedDocRaw = "sharaaa Doctor (Neurology)";
        
        apptDoc = apptDoc.trim().toLowerCase().replace("dr.", "").replace("dr ", "").trim();
        String assignedDoc = assignedDocRaw.trim().toLowerCase().replace("dr.", "").replace("dr ", "").trim();
        
        System.out.println("apptDoc: " + apptDoc);
        System.out.println("assignedDoc: " + assignedDoc);
        
        boolean match = apptDoc.contains(assignedDoc) || assignedDoc.contains(apptDoc) || apptDoc.equalsIgnoreCase(assignedDoc);
        System.out.println("Match: " + match);
        
        // Also let's check LocalDate
        System.out.println("LocalDate.now(): " + java.time.LocalDate.now().toString());
    }
}
