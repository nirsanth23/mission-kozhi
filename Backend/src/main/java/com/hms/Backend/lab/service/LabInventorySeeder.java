package com.hms.Backend.lab.service;

import com.hms.Backend.lab.model.LabInventoryItem;
import com.hms.Backend.lab.model.LabTestReagentConfig;
import com.hms.Backend.lab.repository.LabInventoryItemRepository;
import com.hms.Backend.lab.repository.LabTestReagentConfigRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Component
@RequiredArgsConstructor
public class LabInventorySeeder implements CommandLineRunner {

    private final LabInventoryItemRepository itemRepository;
    private final LabTestReagentConfigRepository configRepository;

    @Override
    public void run(String... args) throws Exception {
        if (itemRepository.count() == 0) {
            seedItems();
            seedConfigs();
        }
    }

    private void seedItems() {
        List<LabInventoryItem> items = new ArrayList<>();

        // HEMATOLOGY LAB
        items.add(createItem("Diluent Solution", "LAB-HEM-001", "Hematology Lab", "ml", 5000, 1000, 8));
        items.add(createItem("Lyse Reagent", "LAB-HEM-002", "Hematology Lab", "ml", 2000, 500, 6));
        items.add(createItem("Rinse Solution", "LAB-HEM-003", "Hematology Lab", "ml", 3000, 800, 10));
        items.add(createItem("EDTA Tubes", "LAB-HEM-004", "Hematology Lab", "units", 500, 100, 18));
        items.add(createItem("Control Blood", "LAB-HEM-005", "Hematology Lab", "vials", 20, 5, 2));
        items.add(createItem("ESR Tubes (Westergren)", "LAB-HEM-006", "Hematology Lab", "units", 200, 50, 12));
        items.add(createItem("Sodium Citrate Solution", "LAB-HEM-007", "Hematology Lab", "ml", 1000, 200, 9));
        items.add(createItem("Platelet Diluent", "LAB-HEM-008", "Hematology Lab", "ml", 800, 200, 7));

        // BIOCHEMISTRY LAB
        items.add(createItem("Glucose Reagent Kit", "LAB-BIO-001", "Biochemistry Lab", "ml", 500, 100, 4));
        items.add(createItem("Cholesterol Reagent", "LAB-BIO-002", "Biochemistry Lab", "ml", 400, 80, 5));
        items.add(createItem("HDL Precipitant", "LAB-BIO-003", "Biochemistry Lab", "ml", 300, 60, 6));
        items.add(createItem("Triglyceride Reagent", "LAB-BIO-004", "Biochemistry Lab", "ml", 400, 80, 5));
        items.add(createItem("ALT Reagent", "LAB-BIO-005", "Biochemistry Lab", "ml", 300, 60, 4));
        items.add(createItem("AST Reagent", "LAB-BIO-006", "Biochemistry Lab", "ml", 300, 60, 4));
        items.add(createItem("Creatinine Reagent", "LAB-BIO-007", "Biochemistry Lab", "ml", 400, 100, 6));
        items.add(createItem("Electrolyte Analyzer Reagent", "LAB-BIO-008", "Biochemistry Lab", "ml", 1000, 200, 8));
        items.add(createItem("Plain Collection Tubes", "LAB-BIO-009", "Biochemistry Lab", "units", 600, 100, 24));
        items.add(createItem("Calibrator Solution", "LAB-BIO-010", "Biochemistry Lab", "ml", 100, 20, 3));

        // MICROBIOLOGY LAB
        items.add(createItem("CLED Agar Plates", "LAB-MIC-001", "Microbiology Lab", "units", 100, 20, 3));
        items.add(createItem("Blood Agar Plates", "LAB-MIC-002", "Microbiology Lab", "units", 80, 15, 2));
        items.add(createItem("Mueller-Hinton Agar", "LAB-MIC-003", "Microbiology Lab", "units", 60, 10, 3));
        items.add(createItem("Blood Culture Bottles Aerobic", "LAB-MIC-004", "Microbiology Lab", "units", 50, 10, 6));
        items.add(createItem("Blood Culture Bottles Anaerobic", "LAB-MIC-005", "Microbiology Lab", "units", 50, 10, 6));
        items.add(createItem("Urine Collection Containers", "LAB-MIC-006", "Microbiology Lab", "units", 200, 50, 36));
        items.add(createItem("Inoculating Loops", "LAB-MIC-007", "Microbiology Lab", "units", 500, 100, 36));
        items.add(createItem("Ciprofloxacin Antibiotic Discs", "LAB-MIC-008", "Microbiology Lab", "units", 100, 20, 4));
        items.add(createItem("Ampicillin Antibiotic Discs", "LAB-MIC-009", "Microbiology Lab", "units", 100, 20, 4));
        items.add(createItem("Ceftriaxone Antibiotic Discs", "LAB-MIC-010", "Microbiology Lab", "units", 100, 20, 4));
        items.add(createItem("Gentamicin Antibiotic Discs", "LAB-MIC-011", "Microbiology Lab", "units", 100, 20, 4));
        items.add(createItem("McFarland Standard", "LAB-MIC-012", "Microbiology Lab", "vials", 10, 2, 12));
        items.add(createItem("Normal Saline", "LAB-MIC-013", "Microbiology Lab", "ml", 2000, 500, 18));
        items.add(createItem("Microscope Slides", "LAB-MIC-014", "Microbiology Lab", "units", 300, 50, 60));
        items.add(createItem("Cover Slips", "LAB-MIC-015", "Microbiology Lab", "units", 500, 100, 60));
        items.add(createItem("Stool Collection Containers", "LAB-MIC-016", "Microbiology Lab", "units", 200, 50, 36));

        // IMMUNOLOGY LAB
        items.add(createItem("HIV Rapid Test Kits", "LAB-IMM-001", "Immunology Lab", "units", 50, 10, 8));
        items.add(createItem("Dengue Combo Test Kits", "LAB-IMM-002", "Immunology Lab", "units", 50, 10, 6));
        items.add(createItem("COVID-19 PCR Kit", "LAB-IMM-003", "Immunology Lab", "units", 30, 5, 5));
        items.add(createItem("HBsAg ELISA Kit", "LAB-IMM-004", "Immunology Lab", "units", 20, 5, 4));
        items.add(createItem("RNA Extraction Kit", "LAB-IMM-005", "Immunology Lab", "units", 20, 5, 6));
        items.add(createItem("Assay Buffer", "LAB-IMM-006", "Immunology Lab", "ml", 500, 100, 8));
        items.add(createItem("PCR Tubes", "LAB-IMM-007", "Immunology Lab", "units", 200, 50, 24));
        items.add(createItem("Nasopharyngeal Swabs", "LAB-IMM-008", "Immunology Lab", "units", 100, 20, 12));
        items.add(createItem("Viral Transport Media", "LAB-IMM-009", "Immunology Lab", "units", 50, 10, 6));

        // PATHOLOGY LAB
        items.add(createItem("Formalin 10% Buffered", "LAB-PAT-001", "Pathology Lab", "ml", 5000, 1000, 24));
        items.add(createItem("Paraffin Wax", "LAB-PAT-002", "Pathology Lab", "units", 20, 5, 36));
        items.add(createItem("Tissue Cassettes", "LAB-PAT-003", "Pathology Lab", "units", 500, 100, 36));
        items.add(createItem("Hematoxylin Stain", "LAB-PAT-004", "Pathology Lab", "ml", 500, 100, 12));
        items.add(createItem("Eosin Stain", "LAB-PAT-005", "Pathology Lab", "ml", 500, 100, 12));
        items.add(createItem("Xylene", "LAB-PAT-006", "Pathology Lab", "ml", 2000, 500, 18));
        items.add(createItem("Ethanol 95%", "LAB-PAT-007", "Pathology Lab", "ml", 3000, 500, 24));
        items.add(createItem("Embedding Medium", "LAB-PAT-008", "Pathology Lab", "ml", 500, 100, 12));
        items.add(createItem("Cervical Brush", "LAB-PAT-009", "Pathology Lab", "units", 100, 20, 24));
        items.add(createItem("Papanicolaou Stain Kit", "LAB-PAT-010", "Pathology Lab", "units", 10, 2, 6));
        items.add(createItem("Fixative Spray", "LAB-PAT-011", "Pathology Lab", "units", 20, 5, 12));
        items.add(createItem("Microscope Slides (Path)", "LAB-PAT-012", "Pathology Lab", "units", 300, 50, 60));

        itemRepository.saveAll(items);
    }

    private void seedConfigs() {
        List<LabTestReagentConfig> configs = new ArrayList<>();

        // CBC001
        configs.add(createConfig("CBC001", "Complete Blood Count", "Hematology Lab", "Diluent Solution", 3.0));
        configs.add(createConfig("CBC001", "Complete Blood Count", "Hematology Lab", "Lyse Reagent", 1.0));
        configs.add(createConfig("CBC001", "Complete Blood Count", "Hematology Lab", "Rinse Solution", 0.5));
        configs.add(createConfig("CBC001", "Complete Blood Count", "Hematology Lab", "EDTA Tubes", 1.0));

        // Hemoglobin Test
        configs.add(createConfig("HEM002", "Hemoglobin Test", "Hematology Lab", "EDTA Tubes", 1.0));
        configs.add(createConfig("HEM002", "Hemoglobin Test", "Hematology Lab", "Diluent Solution", 1.0));

        // ESR
        configs.add(createConfig("ESR003", "ESR", "Hematology Lab", "ESR Tubes (Westergren)", 1.0));
        configs.add(createConfig("ESR003", "ESR", "Hematology Lab", "Sodium Citrate Solution", 0.4));

        // Platelet Count
        configs.add(createConfig("PLT004", "Platelet Count", "Hematology Lab", "EDTA Tubes", 1.0));
        configs.add(createConfig("PLT004", "Platelet Count", "Hematology Lab", "Platelet Diluent", 2.0));

        // Fasting Blood Sugar
        configs.add(createConfig("FBS005", "Fasting Blood Sugar", "Biochemistry Lab", "Glucose Reagent Kit", 1.0));
        configs.add(createConfig("FBS005", "Fasting Blood Sugar", "Biochemistry Lab", "Plain Collection Tubes", 1.0));

        // Lipid Profile
        configs.add(createConfig("LIP006", "Lipid Profile", "Biochemistry Lab", "Cholesterol Reagent", 1.0));
        configs.add(createConfig("LIP006", "Lipid Profile", "Biochemistry Lab", "HDL Precipitant", 0.5));
        configs.add(createConfig("LIP006", "Lipid Profile", "Biochemistry Lab", "Triglyceride Reagent", 1.0));
        configs.add(createConfig("LIP006", "Lipid Profile", "Biochemistry Lab", "Plain Collection Tubes", 1.0));

        // LFT
        configs.add(createConfig("LFT007", "LFT", "Biochemistry Lab", "ALT Reagent", 1.0));
        configs.add(createConfig("LFT007", "LFT", "Biochemistry Lab", "AST Reagent", 1.0));
        configs.add(createConfig("LFT007", "LFT", "Biochemistry Lab", "Plain Collection Tubes", 1.0));

        // Renal Function
        configs.add(createConfig("KFT008", "Renal Function", "Biochemistry Lab", "Creatinine Reagent", 1.0));
        configs.add(createConfig("KFT008", "Renal Function", "Biochemistry Lab", "Plain Collection Tubes", 1.0));

        // Electrolytes
        configs.add(createConfig("ELY009", "Electrolytes", "Biochemistry Lab", "Electrolyte Analyzer Reagent", 2.0));
        configs.add(createConfig("ELY009", "Electrolytes", "Biochemistry Lab", "Plain Collection Tubes", 1.0));

        // Urine Culture
        configs.add(createConfig("URC010", "Urine Culture", "Microbiology Lab", "CLED Agar Plates", 1.0));
        configs.add(createConfig("URC010", "Urine Culture", "Microbiology Lab", "Urine Collection Containers", 1.0));
        configs.add(createConfig("URC010", "Urine Culture", "Microbiology Lab", "Inoculating Loops", 2.0));

        // Blood Culture
        configs.add(createConfig("BLC011", "Blood Culture", "Microbiology Lab", "Blood Culture Bottles Aerobic", 1.0));
        configs.add(createConfig("BLC011", "Blood Culture", "Microbiology Lab", "Blood Culture Bottles Anaerobic", 1.0));

        // Stool Test
        configs.add(createConfig("STC012", "Stool Test", "Microbiology Lab", "Stool Collection Containers", 1.0));
        configs.add(createConfig("STC012", "Stool Test", "Microbiology Lab", "Microscope Slides", 1.0));
        configs.add(createConfig("STC012", "Stool Test", "Microbiology Lab", "Cover Slips", 1.0));

        // Antibiotic Sensitivity
        configs.add(createConfig("ABS013", "Antibiotic Sensitivity", "Microbiology Lab", "Mueller-Hinton Agar", 1.0));
        configs.add(createConfig("ABS013", "Antibiotic Sensitivity", "Microbiology Lab", "Ciprofloxacin Antibiotic Discs", 1.0));
        configs.add(createConfig("ABS013", "Antibiotic Sensitivity", "Microbiology Lab", "Ampicillin Antibiotic Discs", 1.0));
        configs.add(createConfig("ABS013", "Antibiotic Sensitivity", "Microbiology Lab", "Ceftriaxone Antibiotic Discs", 1.0));
        configs.add(createConfig("ABS013", "Antibiotic Sensitivity", "Microbiology Lab", "Gentamicin Antibiotic Discs", 1.0));
        configs.add(createConfig("ABS013", "Antibiotic Sensitivity", "Microbiology Lab", "McFarland Standard", 0.1));

        // HIV Antibody Test
        configs.add(createConfig("HIV015", "HIV Antibody Test", "Immunology Lab", "HIV Rapid Test Kits", 1.0));

        // Dengue Antibody Test
        configs.add(createConfig("DEN014", "Dengue Antibody Test", "Immunology Lab", "Dengue Combo Test Kits", 1.0));

        // COVID-19 PCR
        configs.add(createConfig("COV016", "COVID-19 PCR", "Immunology Lab", "COVID-19 PCR Kit", 1.0));
        configs.add(createConfig("COV016", "COVID-19 PCR", "Immunology Lab", "RNA Extraction Kit", 1.0));
        configs.add(createConfig("COV016", "COVID-19 PCR", "Immunology Lab", "PCR Tubes", 2.0));
        configs.add(createConfig("COV016", "COVID-19 PCR", "Immunology Lab", "Nasopharyngeal Swabs", 1.0));
        configs.add(createConfig("COV016", "COVID-19 PCR", "Immunology Lab", "Viral Transport Media", 1.0));

        // Hepatitis B SAg
        configs.add(createConfig("HEP017", "Hepatitis B SAg", "Immunology Lab", "HBsAg ELISA Kit", 1.0));
        configs.add(createConfig("HEP017", "Hepatitis B SAg", "Immunology Lab", "Assay Buffer", 2.0));

        // Biopsy Report
        configs.add(createConfig("BIO018", "Biopsy Report", "Pathology Lab", "Tissue Cassettes", 2.0));
        configs.add(createConfig("BIO018", "Biopsy Report", "Pathology Lab", "Formalin 10% Buffered", 10.0));
        configs.add(createConfig("BIO018", "Biopsy Report", "Pathology Lab", "Hematoxylin Stain", 2.0));
        configs.add(createConfig("BIO018", "Biopsy Report", "Pathology Lab", "Eosin Stain", 2.0));
        configs.add(createConfig("BIO018", "Biopsy Report", "Pathology Lab", "Xylene", 5.0));
        configs.add(createConfig("BIO018", "Biopsy Report", "Pathology Lab", "Ethanol 95%", 5.0));
        configs.add(createConfig("BIO018", "Biopsy Report", "Pathology Lab", "Embedding Medium", 3.0));
        configs.add(createConfig("BIO018", "Biopsy Report", "Pathology Lab", "Microscope Slides (Path)", 2.0));

        // Cancer Detection Test (Assuming same code or similar)
        configs.add(createConfig("CAN019", "Cancer Detection Test", "Pathology Lab", "Tissue Cassettes", 2.0));
        configs.add(createConfig("CAN019", "Cancer Detection Test", "Pathology Lab", "Formalin 10% Buffered", 10.0));
        configs.add(createConfig("CAN019", "Cancer Detection Test", "Pathology Lab", "Hematoxylin Stain", 2.0));
        configs.add(createConfig("CAN019", "Cancer Detection Test", "Pathology Lab", "Eosin Stain", 2.0));
        configs.add(createConfig("CAN019", "Cancer Detection Test", "Pathology Lab", "Xylene", 5.0));
        configs.add(createConfig("CAN019", "Cancer Detection Test", "Pathology Lab", "Ethanol 95%", 5.0));
        configs.add(createConfig("CAN019", "Cancer Detection Test", "Pathology Lab", "Embedding Medium", 3.0));
        configs.add(createConfig("CAN019", "Cancer Detection Test", "Pathology Lab", "Microscope Slides (Path)", 2.0));

        // Pap Smear
        configs.add(createConfig("PAP020", "Pap Smear", "Pathology Lab", "Cervical Brush", 1.0));
        configs.add(createConfig("PAP020", "Pap Smear", "Pathology Lab", "Papanicolaou Stain Kit", 0.1));
        configs.add(createConfig("PAP020", "Pap Smear", "Pathology Lab", "Fixative Spray", 1.0));
        configs.add(createConfig("PAP020", "Pap Smear", "Pathology Lab", "Microscope Slides (Path)", 2.0));

        configRepository.saveAll(configs);
    }

    private LabInventoryItem createItem(String name, String code, String cat, String unit, double qty, double min, int expMonths) {
        return LabInventoryItem.builder()
                .itemName(name)
                .itemCode(code)
                .labCategory(cat)
                .unit(unit)
                .currentQuantity(BigDecimal.valueOf(qty))
                .minimumThreshold(BigDecimal.valueOf(min))
                .expiryDate(LocalDate.now().plusMonths(expMonths))
                .status("SUFFICIENT")
                .createdBy("SYSTEM")
                .build();
    }

    private LabTestReagentConfig createConfig(String testCode, String testName, String labCat, String itemName, double qty) {
        // Find item by name and lab cat
        LabInventoryItem item = itemRepository.findByLabCategory(labCat).stream()
                .filter(i -> i.getItemName().equals(itemName))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Item not found during seeding: " + itemName));

        return LabTestReagentConfig.builder()
                .testCode(testCode)
                .testName(testName)
                .labCategory(labCat)
                .itemId(item.getId())
                .itemName(itemName)
                .quantityPerTest(BigDecimal.valueOf(qty))
                .unit(item.getUnit())
                .isActive(true)
                .build();
    }
}
