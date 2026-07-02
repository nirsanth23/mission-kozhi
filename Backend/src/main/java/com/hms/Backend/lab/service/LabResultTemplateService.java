package com.hms.Backend.lab.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hms.Backend.lab.dto.LabResultTemplateDto;
import com.hms.Backend.lab.dto.LabResultTemplateDto.ParameterTemplate;
import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class LabResultTemplateService {

    // Antibiotic list
    private static final List<String> SENSITIVITY_ANTIBIOTICS = Arrays.asList(
            "Ampicillin", "Amoxicillin", "Ciprofloxacin", "Gentamicin", "Ceftriaxone",
            "Cotrimoxazole", "Meropenem", "Azithromycin", "Clindamycin", "Metronidazole");

    // Template map
    private static final Map<String, LabResultTemplateDto> TEMPLATES = new HashMap<>();

    static {
        // Hematology

        TEMPLATES.put("CBC001", LabResultTemplateDto.builder()
                .resultType("MULTIPLE_NUMERIC")
                .parameters(Arrays.asList(
                        param("WBC", "x10³/µL", 4.5, 11.0),
                        param("RBC", "x10⁶/µL", 4.5, 5.9),
                        param("Hemoglobin", "g/dL", 13.5, 17.5),
                        param("Hematocrit", "%", 41.0, 53.0),
                        param("MCV", "fL", 80.0, 100.0),
                        param("MCH", "pg", 27.0, 33.0),
                        param("MCHC", "g/dL", 32.0, 36.0),
                        param("Platelets", "x10³/µL", 150.0, 400.0),
                        param("Neutrophils", "%", 50.0, 70.0),
                        param("Lymphocytes", "%", 20.0, 40.0),
                        param("Monocytes", "%", 2.0, 8.0)))
                .build());

        TEMPLATES.put("HEM002", LabResultTemplateDto.builder()
                .resultType("NUMERIC")
                .parameters(List.of(param("Hemoglobin", "g/dL", 13.5, 17.5)))
                .build());

        TEMPLATES.put("ESR003", LabResultTemplateDto.builder()
                .resultType("NUMERIC")
                .parameters(List.of(param("ESR", "mm/hr", 2.0, 20.0)))
                .build());

        TEMPLATES.put("PLT004", LabResultTemplateDto.builder()
                .resultType("NUMERIC")
                .parameters(List.of(param("Platelet Count", "x10³/µL", 150.0, 400.0)))
                .build());

        // Biochemistry

        TEMPLATES.put("FBS005", LabResultTemplateDto.builder()
                .resultType("NUMERIC")
                .parameters(List.of(param("Fasting Blood Sugar", "mg/dL", 70.0, 100.0)))
                .build());

        TEMPLATES.put("LIP006", LabResultTemplateDto.builder()
                .resultType("MULTIPLE_NUMERIC")
                .parameters(Arrays.asList(
                        param("Total Cholesterol", "mg/dL", 0.0, 200.0),
                        param("LDL Cholesterol", "mg/dL", 0.0, 100.0),
                        param("HDL Cholesterol", "mg/dL", 40.0, 60.0),
                        param("Triglycerides", "mg/dL", 0.0, 150.0),
                        param("VLDL", "mg/dL", 2.0, 30.0)))
                .build());

        TEMPLATES.put("LFT007", LabResultTemplateDto.builder()
                .resultType("MULTIPLE_NUMERIC")
                .parameters(Arrays.asList(
                        param("ALT (SGPT)", "U/L", 7.0, 56.0),
                        param("AST (SGOT)", "U/L", 10.0, 40.0),
                        param("ALP", "U/L", 44.0, 147.0),
                        param("Total Bilirubin", "mg/dL", 0.1, 1.2),
                        param("Direct Bilirubin", "mg/dL", 0.0, 0.3),
                        param("Total Protein", "g/dL", 6.0, 8.3),
                        param("Albumin", "g/dL", 3.5, 5.0),
                        param("GGT", "U/L", 8.0, 61.0)))
                .build());

        TEMPLATES.put("KFT008", LabResultTemplateDto.builder()
                .resultType("MULTIPLE_NUMERIC")
                .parameters(Arrays.asList(
                        param("Creatinine", "mg/dL", 0.7, 1.3),
                        param("BUN", "mg/dL", 7.0, 20.0),
                        param("Uric Acid", "mg/dL", 3.5, 7.2),
                        param("eGFR", "mL/min", 60.0, 120.0)))
                .build());

        TEMPLATES.put("ELY009", LabResultTemplateDto.builder()
                .resultType("MULTIPLE_NUMERIC")
                .parameters(Arrays.asList(
                        param("Sodium", "mEq/L", 136.0, 145.0),
                        param("Potassium", "mEq/L", 3.5, 5.1),
                        param("Chloride", "mEq/L", 98.0, 107.0),
                        param("Bicarbonate", "mEq/L", 22.0, 29.0)))
                .build());

        // Microbiology

        TEMPLATES.put("URC010", LabResultTemplateDto.builder()
                .resultType("SENSITIVITY_TABLE")
                .antibiotics(SENSITIVITY_ANTIBIOTICS)
                .build());

        TEMPLATES.put("BLC011", LabResultTemplateDto.builder()
                .resultType("SENSITIVITY_TABLE")
                .antibiotics(SENSITIVITY_ANTIBIOTICS)
                .build());

        TEMPLATES.put("STC012", LabResultTemplateDto.builder()
                .resultType("STRUCTURED_TEXT")
                .positiveNegativeOptions(Arrays.asList(
                        "ovaPresent", "cystsPresent", "occultBlood",
                        "pusCells", "rbcPresent", "fatGlobules"))
                .build());

        TEMPLATES.put("ABS013", LabResultTemplateDto.builder()
                .resultType("SENSITIVITY_TABLE")
                .antibiotics(SENSITIVITY_ANTIBIOTICS)
                .build());

        // Immunology

        TEMPLATES.put("DEN014", LabResultTemplateDto.builder()
                .resultType("MULTIPLE_NUMERIC")
                .parameters(Arrays.asList(
                        param("Dengue IgG Antibody", "Index", 0.0, 1.80),
                        param("Dengue IgM Antibody", "Index", 0.0, 0.90)))
                .build());

        TEMPLATES.put("HIV015", LabResultTemplateDto.builder()
                .resultType("POSITIVE_NEGATIVE")
                .build());

        TEMPLATES.put("COV016", LabResultTemplateDto.builder()
                .resultType("POSITIVE_NEGATIVE")
                .positiveNegativeOptions(List.of("COVID-19 PCR"))
                .build());

        TEMPLATES.put("HEP017", LabResultTemplateDto.builder()
                .resultType("POSITIVE_NEGATIVE")
                .build());

        // Pathology

        TEMPLATES.put("BIO018", LabResultTemplateDto.builder()
                .resultType("FILE")
                .build());

        TEMPLATES.put("CAN019", LabResultTemplateDto.builder()
                .resultType("FILE")
                .build());

        TEMPLATES.put("PAP020", LabResultTemplateDto.builder()
                .resultType("STRUCTURED_TEXT")
                .positiveNegativeOptions(Arrays.asList(
                        "bethesdaClass", "adequacy", "comments"))
                .build());
    }

    private final DoctorLabTestRepository testRepository;
    private final ObjectMapper objectMapper;

    public LabResultTemplateService(DoctorLabTestRepository testRepository, ObjectMapper objectMapper) {
        this.testRepository = testRepository;
        this.objectMapper = objectMapper;
    }

    // Get template
    public LabResultTemplateDto getTemplate(Long itemId, String testCode, String testName) {
        Optional<DoctorLabTest> dbTestOpt = testRepository.findByTestCodeIgnoreCase(testCode);
        String finalResultType = "NUMERIC";
        List<ParameterTemplate> finalParameters = null;
        List<String> finalAntibiotics = null;
        List<String> finalPositiveNegativeOptions = null;

        // 1. Get default settings from hardcoded TEMPLATES map if available
        LabResultTemplateDto base = TEMPLATES.get(testCode);
        if (base != null) {
            finalResultType = base.getResultType();
            finalParameters = base.getParameters();
            finalAntibiotics = base.getAntibiotics();
            finalPositiveNegativeOptions = base.getPositiveNegativeOptions();
        }

        // 2. Override with custom settings from database if available
        if (dbTestOpt.isPresent()) {
            DoctorLabTest dbTest = dbTestOpt.get();
            if (dbTest.getResultType() != null) {
                finalResultType = dbTest.getResultType().name();
            }
            if (dbTest.getParameterSchema() != null && !dbTest.getParameterSchema().trim().isEmpty() && !dbTest.getParameterSchema().equals("[]")) {
                try {
                    ParameterTemplate[] parsed = objectMapper.readValue(dbTest.getParameterSchema(), ParameterTemplate[].class);
                    if (parsed != null && parsed.length > 0) {
                        if ("SENSITIVITY_TABLE".equalsIgnoreCase(finalResultType)) {
                            finalAntibiotics = Arrays.stream(parsed)
                                    .map(ParameterTemplate::getName)
                                    .filter(name -> name != null && !name.trim().isEmpty())
                                    .toList();
                            finalParameters = null;
                        } else {
                            finalParameters = Arrays.asList(parsed);
                        }
                    }
                } catch (Exception e) {
                    System.err.println("Error parsing database parameter schema: " + e.getMessage());
                }
            }
        }

        // 3. Fallback defaults if still empty
        if (finalParameters == null && finalAntibiotics == null && finalPositiveNegativeOptions == null) {
            if ("NUMERIC".equalsIgnoreCase(finalResultType) || "MULTIPLE_NUMERIC".equalsIgnoreCase(finalResultType)) {
                finalParameters = List.of(param(testName, "unit", 0.0, 100.0));
            } else if ("POSITIVE_NEGATIVE".equalsIgnoreCase(finalResultType)) {
                finalPositiveNegativeOptions = List.of(testName);
            } else if ("SENSITIVITY_TABLE".equalsIgnoreCase(finalResultType)) {
                finalAntibiotics = SENSITIVITY_ANTIBIOTICS;
            } else if ("STRUCTURED_TEXT".equalsIgnoreCase(finalResultType)) {
                finalPositiveNegativeOptions = List.of(testName);
            }
        }

        return LabResultTemplateDto.builder()
                .itemId(itemId)
                .testCode(testCode)
                .testName(testName)
                .resultType(finalResultType)
                .parameters(finalParameters)
                .antibiotics(finalAntibiotics)
                .positiveNegativeOptions(finalPositiveNegativeOptions)
                .build();
    }

    private static ParameterTemplate param(String name, String unit, Double refLow, Double refHigh) {
        return ParameterTemplate.builder()
                .name(name).unit(unit).refLow(refLow).refHigh(refHigh).build();
    }
}
