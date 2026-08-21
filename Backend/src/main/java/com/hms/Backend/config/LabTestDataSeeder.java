package com.hms.Backend.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.jdbc.core.JdbcTemplate;

import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;
import com.hms.Backend.lab.model.enums.LabCategory;
import com.hms.Backend.lab.model.enums.ResultType;
import com.hms.Backend.lab.model.enums.SampleType;

import lombok.RequiredArgsConstructor;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@RequiredArgsConstructor
public class LabTestDataSeeder implements CommandLineRunner {

    private final DoctorLabTestRepository testRepository;
    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) {
        try {
            jdbcTemplate.execute("ALTER TABLE doctor_lab_tests DROP CONSTRAINT IF EXISTS doctor_lab_tests_result_type_check");
        } catch (Exception e) {
            System.err.println("Could not drop doctor_lab_tests_result_type_check constraint: " + e.getMessage());
        }

        try {
            Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.columns WHERE LOWER(table_name)='appointments' AND LOWER(column_name)='appointment_id'",
                Integer.class
            );
            if (count == null || count == 0) {
                System.out.println("Column 'appointment_id' is missing in 'appointments' table. Dropping table to trigger clean schema creation.");
                jdbcTemplate.execute("DROP TABLE IF EXISTS appointments CASCADE");
            }
        } catch (Exception e) {
            System.err.println("Could not check/drop appointments table: " + e.getMessage());
        }

        // ── Hematology ───────────────────────────────────────────────────────────
        seed("CBC001", "Complete Blood Count (CBC)", LabCategory.HEMATOLOGY, SampleType.BLOOD, ResultType.MULTIPLE_NUMERIC,
            "[{\"name\":\"WBC\",\"unit\":\"x10\u00b3/\u00b5L\",\"refLow\":4.5,\"refHigh\":11.0}," +
             "{\"name\":\"RBC\",\"unit\":\"x10\u2076/\u00b5L\",\"refLow\":4.5,\"refHigh\":5.9}," +
             "{\"name\":\"Hemoglobin\",\"unit\":\"g/dL\",\"refLow\":13.5,\"refHigh\":17.5}," +
             "{\"name\":\"Hematocrit\",\"unit\":\"%\",\"refLow\":41.0,\"refHigh\":53.0}," +
             "{\"name\":\"MCV\",\"unit\":\"fL\",\"refLow\":80.0,\"refHigh\":100.0}," +
             "{\"name\":\"MCH\",\"unit\":\"pg\",\"refLow\":27.0,\"refHigh\":33.0}," +
             "{\"name\":\"MCHC\",\"unit\":\"g/dL\",\"refLow\":32.0,\"refHigh\":36.0}," +
             "{\"name\":\"Platelets\",\"unit\":\"x10\u00b3/\u00b5L\",\"refLow\":150.0,\"refHigh\":400.0}," +
             "{\"name\":\"Neutrophils\",\"unit\":\"%\",\"refLow\":50.0,\"refHigh\":70.0}," +
             "{\"name\":\"Lymphocytes\",\"unit\":\"%\",\"refLow\":20.0,\"refHigh\":40.0}," +
             "{\"name\":\"Monocytes\",\"unit\":\"%\",\"refLow\":2.0,\"refHigh\":8.0}]");

        seed("HEM002", "Hemoglobin Test", LabCategory.HEMATOLOGY, SampleType.BLOOD, ResultType.NUMERIC,
            "[{\"name\":\"Hemoglobin\",\"unit\":\"g/dL\",\"refLow\":13.5,\"refHigh\":17.5}]");

        seed("ESR003", "ESR (Erythrocyte Sedimentation Rate)", LabCategory.HEMATOLOGY, SampleType.BLOOD, ResultType.NUMERIC,
            "[{\"name\":\"ESR\",\"unit\":\"mm/hr\",\"refLow\":2.0,\"refHigh\":20.0}]");

        seed("PLT004", "Platelet Count", LabCategory.HEMATOLOGY, SampleType.BLOOD, ResultType.NUMERIC,
            "[{\"name\":\"Platelet Count\",\"unit\":\"x10\u00b3/\u00b5L\",\"refLow\":150.0,\"refHigh\":400.0}]");

        // ── Biochemistry ─────────────────────────────────────────────────────────
        seed("FBS005", "Fasting Blood Sugar", LabCategory.BIOCHEMISTRY, SampleType.SERUM, ResultType.NUMERIC,
            "[{\"name\":\"Fasting Blood Sugar\",\"unit\":\"mg/dL\",\"refLow\":70.0,\"refHigh\":100.0}]");

        seed("LIP006", "Lipid Profile", LabCategory.BIOCHEMISTRY, SampleType.SERUM, ResultType.MULTIPLE_NUMERIC,
            "[{\"name\":\"Total Cholesterol\",\"unit\":\"mg/dL\",\"refLow\":0.0,\"refHigh\":200.0}," +
             "{\"name\":\"LDL Cholesterol\",\"unit\":\"mg/dL\",\"refLow\":0.0,\"refHigh\":100.0}," +
             "{\"name\":\"HDL Cholesterol\",\"unit\":\"mg/dL\",\"refLow\":40.0,\"refHigh\":60.0}," +
             "{\"name\":\"Triglycerides\",\"unit\":\"mg/dL\",\"refLow\":0.0,\"refHigh\":150.0}," +
             "{\"name\":\"VLDL\",\"unit\":\"mg/dL\",\"refLow\":2.0,\"refHigh\":30.0}]");

        seed("LFT007", "Liver Function Test (LFT)", LabCategory.BIOCHEMISTRY, SampleType.SERUM, ResultType.MULTIPLE_NUMERIC,
            "[{\"name\":\"ALT (SGPT)\",\"unit\":\"U/L\",\"refLow\":7.0,\"refHigh\":56.0}," +
             "{\"name\":\"AST (SGOT)\",\"unit\":\"U/L\",\"refLow\":10.0,\"refHigh\":40.0}," +
             "{\"name\":\"ALP\",\"unit\":\"U/L\",\"refLow\":44.0,\"refHigh\":147.0}," +
             "{\"name\":\"Total Bilirubin\",\"unit\":\"mg/dL\",\"refLow\":0.1,\"refHigh\":1.2}," +
             "{\"name\":\"Direct Bilirubin\",\"unit\":\"mg/dL\",\"refLow\":0.0,\"refHigh\":0.3}," +
             "{\"name\":\"Total Protein\",\"unit\":\"g/dL\",\"refLow\":6.0,\"refHigh\":8.3}," +
             "{\"name\":\"Albumin\",\"unit\":\"g/dL\",\"refLow\":3.5,\"refHigh\":5.0}," +
             "{\"name\":\"GGT\",\"unit\":\"U/L\",\"refLow\":8.0,\"refHigh\":61.0}]");

        seed("KFT008", "Renal (Kidney) Function Test", LabCategory.BIOCHEMISTRY, SampleType.SERUM, ResultType.MULTIPLE_NUMERIC,
            "[{\"name\":\"Creatinine\",\"unit\":\"mg/dL\",\"refLow\":0.7,\"refHigh\":1.3}," +
             "{\"name\":\"BUN\",\"unit\":\"mg/dL\",\"refLow\":7.0,\"refHigh\":20.0}," +
             "{\"name\":\"Uric Acid\",\"unit\":\"mg/dL\",\"refLow\":3.5,\"refHigh\":7.2}," +
             "{\"name\":\"eGFR\",\"unit\":\"mL/min\",\"refLow\":60.0,\"refHigh\":120.0}]");

        seed("ELY009", "Electrolytes Test", LabCategory.BIOCHEMISTRY, SampleType.SERUM, ResultType.MULTIPLE_NUMERIC,
            "[{\"name\":\"Sodium\",\"unit\":\"mEq/L\",\"refLow\":136.0,\"refHigh\":145.0}," +
             "{\"name\":\"Potassium\",\"unit\":\"mEq/L\",\"refLow\":3.5,\"refHigh\":5.1}," +
             "{\"name\":\"Chloride\",\"unit\":\"mEq/L\",\"refLow\":98.0,\"refHigh\":107.0}," +
             "{\"name\":\"Bicarbonate\",\"unit\":\"mEq/L\",\"refLow\":22.0,\"refHigh\":29.0}]");

        // ── Microbiology ─────────────────────────────────────────────────────────
        seed("URC010", "Urine Culture",       LabCategory.MICROBIOLOGY, SampleType.URINE,   ResultType.SENSITIVITY_TABLE, "[]");
        seed("BLC011", "Blood Culture",        LabCategory.MICROBIOLOGY, SampleType.BLOOD,   ResultType.SENSITIVITY_TABLE, "[]");
        seed("STC012", "Stool Test",           LabCategory.MICROBIOLOGY, SampleType.STOOL,   ResultType.STRUCTURED_TEXT,   "[]");
        seed("ABS013", "Antibiotic Sensitivity",LabCategory.MICROBIOLOGY, SampleType.CULTURE, ResultType.SENSITIVITY_TABLE, "[]");

        // ── Immunology ───────────────────────────────────────────────────────────
        seed("DEN014", "Dengue Antibody Test", LabCategory.IMMUNOLOGY, SampleType.SERUM, ResultType.MULTIPLE_NUMERIC,
            "[{\"name\":\"Dengue IgG Antibody\",\"unit\":\"Index\",\"refLow\":0.0,\"refHigh\":1.80}," +
             "{\"name\":\"Dengue IgM Antibody\",\"unit\":\"Index\",\"refLow\":0.0,\"refHigh\":0.90}]");

        seed("HIV015", "HIV Antibody Test",           LabCategory.IMMUNOLOGY, SampleType.SERUM, ResultType.POSITIVE_NEGATIVE, "[]");
        seed("COV016", "COVID-19 PCR Test",           LabCategory.IMMUNOLOGY, SampleType.SWAB,  ResultType.POSITIVE_NEGATIVE, "[]");
        seed("HEP017", "Hepatitis B Surface Antigen", LabCategory.IMMUNOLOGY, SampleType.SERUM, ResultType.POSITIVE_NEGATIVE, "[]");

        // ── Pathology ────────────────────────────────────────────────────────────
        seed("BIO018", "Biopsy Report",        LabCategory.PATHOLOGY, SampleType.TISSUE, ResultType.TEXT_REPORT, "[]");
        seed("CAN019", "Cancer Detection Test", LabCategory.PATHOLOGY, SampleType.TISSUE, ResultType.TEXT_REPORT, "[]");
        seed("PAP020", "Pap Smear",             LabCategory.PATHOLOGY, SampleType.CELLS,  ResultType.TEXT,        "[]");
    }

    private void seed(String code, String name, LabCategory cat, SampleType sample, ResultType result, String parameterSchema) {
        DoctorLabTest test = testRepository.findByTestCodeIgnoreCase(code).orElse(new DoctorLabTest());
        test.setTestCode(code);
        test.setTestName(name);
        test.setLabCategory(cat);
        test.setSampleType(sample);
        test.setResultType(result);
        // Always persist the canonical parameter schema so the admin table can display it
        test.setParameterSchema(parameterSchema);
        testRepository.save(test);
    }
}
