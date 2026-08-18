import os

# Update PatientVisitDetailedTimelineDto.java
filepath = 'Backend/src/main/java/com/hms/Backend/doctor/dto/PatientVisitDetailedTimelineDto.java'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add fields before compareTo
inject = """    // Medical Notes details (when eventType = "medical note")
    private String medicalNoteText;
    private String medicalNoteDoctorName;
    private List<ClinicalNoteAttachmentDto> medicalNoteAttachments;

    // Allergy details (when eventType = "allergy")
    private String allergyDetails;
    private String allergyDoctorName;

    @Override
"""

content = content.replace("    @Override\n", inject)

# Add import for ClinicalNoteAttachmentDto
import_inject = """import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import com.hms.Backend.doctor.dto.ClinicalNoteAttachmentDto;"""

content = content.replace("import lombok.Data;\nimport java.time.LocalDate;\nimport java.time.LocalDateTime;\nimport java.time.LocalTime;\nimport java.util.List;", import_inject)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
