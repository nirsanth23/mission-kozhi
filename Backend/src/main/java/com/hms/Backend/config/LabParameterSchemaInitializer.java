package com.hms.Backend.config;

import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Runs on every startup and ensures all seeded lab tests have their
 * parameterSchema column populated. This is idempotent — it only writes
 * when the current value is null or empty.
 */
@Component
@Order(10)
@RequiredArgsConstructor
public class LabParameterSchemaInitializer implements CommandLineRunner {

    private final DoctorLabTestRepository testRepository;

    // Canonical parameter JSON for each test code (matches LabResultTemplateService)
    private static final Map<String, String> SCHEMAS = Map.ofEntries(
        Map.entry("CBC001",
            "[{\"name\":\"WBC\",\"unit\":\"x10³/µL\",\"refLow\":4.5,\"refHigh\":11.0}," +
             "{\"name\":\"RBC\",\"unit\":\"x10⁶/µL\",\"refLow\":4.5,\"refHigh\":5.9}," +
             "{\"name\":\"Hemoglobin\",\"unit\":\"g/dL\",\"refLow\":13.5,\"refHigh\":17.5}," +
             "{\"name\":\"Hematocrit\",\"unit\":\"%\",\"refLow\":41.0,\"refHigh\":53.0}," +
             "{\"name\":\"MCV\",\"unit\":\"fL\",\"refLow\":80.0,\"refHigh\":100.0}," +
             "{\"name\":\"MCH\",\"unit\":\"pg\",\"refLow\":27.0,\"refHigh\":33.0}," +
             "{\"name\":\"MCHC\",\"unit\":\"g/dL\",\"refLow\":32.0,\"refHigh\":36.0}," +
             "{\"name\":\"Platelets\",\"unit\":\"x10³/µL\",\"refLow\":150.0,\"refHigh\":400.0}," +
             "{\"name\":\"Neutrophils\",\"unit\":\"%\",\"refLow\":50.0,\"refHigh\":70.0}," +
             "{\"name\":\"Lymphocytes\",\"unit\":\"%\",\"refLow\":20.0,\"refHigh\":40.0}," +
             "{\"name\":\"Monocytes\",\"unit\":\"%\",\"refLow\":2.0,\"refHigh\":8.0}]"),
        Map.entry("HEM002",
            "[{\"name\":\"Hemoglobin\",\"unit\":\"g/dL\",\"refLow\":13.5,\"refHigh\":17.5}]"),
        Map.entry("ESR003",
            "[{\"name\":\"ESR\",\"unit\":\"mm/hr\",\"refLow\":2.0,\"refHigh\":20.0}]"),
        Map.entry("PLT004",
            "[{\"name\":\"Platelet Count\",\"unit\":\"x10³/µL\",\"refLow\":150.0,\"refHigh\":400.0}]"),
        Map.entry("FBS005",
            "[{\"name\":\"Fasting Blood Sugar\",\"unit\":\"mg/dL\",\"refLow\":70.0,\"refHigh\":100.0}]"),
        Map.entry("LIP006",
            "[{\"name\":\"Total Cholesterol\",\"unit\":\"mg/dL\",\"refLow\":0.0,\"refHigh\":200.0}," +
             "{\"name\":\"LDL Cholesterol\",\"unit\":\"mg/dL\",\"refLow\":0.0,\"refHigh\":100.0}," +
             "{\"name\":\"HDL Cholesterol\",\"unit\":\"mg/dL\",\"refLow\":40.0,\"refHigh\":60.0}," +
             "{\"name\":\"Triglycerides\",\"unit\":\"mg/dL\",\"refLow\":0.0,\"refHigh\":150.0}," +
             "{\"name\":\"VLDL\",\"unit\":\"mg/dL\",\"refLow\":2.0,\"refHigh\":30.0}]"),
        Map.entry("LFT007",
            "[{\"name\":\"ALT (SGPT)\",\"unit\":\"U/L\",\"refLow\":7.0,\"refHigh\":56.0}," +
             "{\"name\":\"AST (SGOT)\",\"unit\":\"U/L\",\"refLow\":10.0,\"refHigh\":40.0}," +
             "{\"name\":\"ALP\",\"unit\":\"U/L\",\"refLow\":44.0,\"refHigh\":147.0}," +
             "{\"name\":\"Total Bilirubin\",\"unit\":\"mg/dL\",\"refLow\":0.1,\"refHigh\":1.2}," +
             "{\"name\":\"Direct Bilirubin\",\"unit\":\"mg/dL\",\"refLow\":0.0,\"refHigh\":0.3}," +
             "{\"name\":\"Total Protein\",\"unit\":\"g/dL\",\"refLow\":6.0,\"refHigh\":8.3}," +
             "{\"name\":\"Albumin\",\"unit\":\"g/dL\",\"refLow\":3.5,\"refHigh\":5.0}," +
             "{\"name\":\"GGT\",\"unit\":\"U/L\",\"refLow\":8.0,\"refHigh\":61.0}]"),
        Map.entry("KFT008",
            "[{\"name\":\"Creatinine\",\"unit\":\"mg/dL\",\"refLow\":0.7,\"refHigh\":1.3}," +
             "{\"name\":\"BUN\",\"unit\":\"mg/dL\",\"refLow\":7.0,\"refHigh\":20.0}," +
             "{\"name\":\"Uric Acid\",\"unit\":\"mg/dL\",\"refLow\":3.5,\"refHigh\":7.2}," +
             "{\"name\":\"eGFR\",\"unit\":\"mL/min\",\"refLow\":60.0,\"refHigh\":120.0}]"),
        Map.entry("ELY009",
            "[{\"name\":\"Sodium\",\"unit\":\"mEq/L\",\"refLow\":136.0,\"refHigh\":145.0}," +
             "{\"name\":\"Potassium\",\"unit\":\"mEq/L\",\"refLow\":3.5,\"refHigh\":5.1}," +
             "{\"name\":\"Chloride\",\"unit\":\"mEq/L\",\"refLow\":98.0,\"refHigh\":107.0}," +
             "{\"name\":\"Bicarbonate\",\"unit\":\"mEq/L\",\"refLow\":22.0,\"refHigh\":29.0}]"),
        Map.entry("DEN014",
            "[{\"name\":\"Dengue IgG Antibody\",\"unit\":\"Index\",\"refLow\":0.0,\"refHigh\":1.80}," +
             "{\"name\":\"Dengue IgM Antibody\",\"unit\":\"Index\",\"refLow\":0.0,\"refHigh\":0.90}]")
    );

    @Override
    public void run(String... args) {
        int updated = 0;
        for (Map.Entry<String, String> entry : SCHEMAS.entrySet()) {
            String code = entry.getKey();
            String schema = entry.getValue();
            try {
                DoctorLabTest test = testRepository.findByTestCodeIgnoreCase(code).orElse(null);
                if (test != null) {
                    String current = test.getParameterSchema();
                    if (current == null || current.isBlank() || current.equals("[]")) {
                        test.setParameterSchema(schema);
                        testRepository.save(test);
                        updated++;
                    }
                }
            } catch (Exception e) {
                System.err.println("LabParameterSchemaInitializer: Could not update " + code + ": " + e.getMessage());
            }
        }
        if (updated > 0) {
            System.out.println("LabParameterSchemaInitializer: Populated parameterSchema for " + updated + " lab test(s).");
        }
    }
}
