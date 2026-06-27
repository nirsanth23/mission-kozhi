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
                System.out.println("⚠️ Column 'appointment_id' is missing in 'appointments' table. Dropping table to trigger clean schema creation.");
                jdbcTemplate.execute("DROP TABLE IF EXISTS appointments CASCADE");
            }
        } catch (Exception e) {
            System.err.println("Could not check/drop appointments table: " + e.getMessage());
        }

        // We will now always run seed to ensure ResultTypes are updated

        // Hematology Lab
        seed("CBC001", "Complete Blood Count (CBC)", LabCategory.HEMATOLOGY, SampleType.BLOOD,
                ResultType.MULTIPLE_NUMERIC);
        seed("HEM002", "Hemoglobin Test", LabCategory.HEMATOLOGY, SampleType.BLOOD, ResultType.NUMERIC);
        seed("ESR003", "ESR (Erythrocyte Sedimentation Rate)", LabCategory.HEMATOLOGY, SampleType.BLOOD,
                ResultType.NUMERIC);
        seed("PLT004", "Platelet Count", LabCategory.HEMATOLOGY, SampleType.BLOOD, ResultType.NUMERIC);

        // Biochemistry Lab
        seed("FBS005", "Fasting Blood Sugar", LabCategory.BIOCHEMISTRY, SampleType.SERUM, ResultType.NUMERIC);
        seed("LIP006", "Lipid Profile", LabCategory.BIOCHEMISTRY, SampleType.SERUM, ResultType.MULTIPLE_NUMERIC);
        seed("LFT007", "Liver Function Test (LFT)", LabCategory.BIOCHEMISTRY, SampleType.SERUM,
                ResultType.MULTIPLE_NUMERIC);
        seed("KFT008", "Renal (Kidney) Function Test", LabCategory.BIOCHEMISTRY, SampleType.SERUM,
                ResultType.MULTIPLE_NUMERIC);
        seed("ELY009", "Electrolytes Test", LabCategory.BIOCHEMISTRY, SampleType.SERUM, ResultType.MULTIPLE_NUMERIC);

        // Microbiology Lab
        seed("URC010", "Urine Culture", LabCategory.MICROBIOLOGY, SampleType.URINE, ResultType.SENSITIVITY_TABLE);
        seed("BLC011", "Blood Culture", LabCategory.MICROBIOLOGY, SampleType.BLOOD, ResultType.SENSITIVITY_TABLE);
        seed("STC012", "Stool Test", LabCategory.MICROBIOLOGY, SampleType.STOOL, ResultType.STRUCTURED_TEXT);
        seed("ABS013", "Antibiotic Sensitivity", LabCategory.MICROBIOLOGY, SampleType.CULTURE, ResultType.SENSITIVITY_TABLE);

        // Immunology Lab
        seed("DEN014", "Dengue Antibody Test", LabCategory.IMMUNOLOGY, SampleType.SERUM, ResultType.POSITIVE_NEGATIVE);
        seed("HIV015", "HIV Antibody Test", LabCategory.IMMUNOLOGY, SampleType.SERUM, ResultType.POSITIVE_NEGATIVE);
        seed("COV016", "COVID-19 PCR Test", LabCategory.IMMUNOLOGY, SampleType.SWAB, ResultType.POSITIVE_NEGATIVE);
        seed("HEP017", "Hepatitis B Surface Antigen", LabCategory.IMMUNOLOGY, SampleType.SERUM,
                ResultType.POSITIVE_NEGATIVE);

        // Pathology Lab
        seed("BIO018", "Biopsy Report", LabCategory.PATHOLOGY, SampleType.TISSUE, ResultType.TEXT_REPORT);
        seed("CAN019", "Cancer Detection Test", LabCategory.PATHOLOGY, SampleType.TISSUE, ResultType.TEXT_REPORT);
        seed("PAP020", "Pap Smear", LabCategory.PATHOLOGY, SampleType.CELLS, ResultType.TEXT);
    }

    private void seed(String code, String name, LabCategory cat, SampleType sample, ResultType result) {
        DoctorLabTest test = testRepository.findByTestCodeIgnoreCase(code).orElse(new DoctorLabTest());
        test.setTestCode(code);
        test.setTestName(name);
        test.setLabCategory(cat);
        test.setSampleType(sample);
        test.setResultType(result);
        testRepository.save(test);
    }
}
