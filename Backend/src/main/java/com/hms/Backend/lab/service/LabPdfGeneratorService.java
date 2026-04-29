package com.hms.Backend.lab.service;

import com.hms.Backend.lab.dto.LabPdfReportData;
import com.hms.Backend.lab.dto.LabPdfReportData.ResultRowData;
import com.itextpdf.io.image.ImageDataFactory;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.events.Event;
import com.itextpdf.kernel.events.IEventHandler;
import com.itextpdf.kernel.events.PdfDocumentEvent;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.geom.Rectangle;
import com.itextpdf.kernel.pdf.PdfPage;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfReader;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.kernel.pdf.canvas.draw.SolidLine;
import com.itextpdf.kernel.utils.PdfMerger;
import com.itextpdf.kernel.pdf.canvas.PdfCanvas;
import com.itextpdf.layout.Canvas;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.*;
import com.itextpdf.layout.properties.HorizontalAlignment;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import com.itextpdf.layout.properties.VerticalAlignment;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class LabPdfGeneratorService {

    @Value("${app.upload.dir:uploads}")
    private String baseUploadDir;

    private static final DeviceRgb DARK_BLUE = new DeviceRgb(26, 60, 94);
    private static final DeviceRgb LIGHT_BLUE_BG = new DeviceRgb(232, 240, 247);
    private static final DeviceRgb RED = new DeviceRgb(220, 38, 38);
    private static final DeviceRgb GREEN = new DeviceRgb(22, 163, 74);
    private static final DeviceRgb ORANGE = new DeviceRgb(217, 119, 6);
    private static final DeviceRgb BORDER_GRAY = new DeviceRgb(148, 163, 184);
    private static final DeviceRgb ALT_ROW_GRAY = new DeviceRgb(248, 250, 252);

    private final DateTimeFormatter fileDateFormatter = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");
    private final DateTimeFormatter displayDateFormatter = DateTimeFormatter.ofPattern("dd-MMM-yyyy HH:mm");
    private final DateTimeFormatter footerDateFormatter = DateTimeFormatter.ofPattern("dd-MMM-yyyy");

    public String generateAndSave(LabPdfReportData data) throws IOException {
        LocalDateTime now = LocalDateTime.now();
        String year = String.valueOf(now.getYear());
        String month = String.format("%02d", now.getMonthValue());
        
        String relativeDir = "lab-reports/" + year + "/" + month;
        String absoluteDirPath = Paths.get(baseUploadDir).resolve(relativeDir).toString();
        Files.createDirectories(Paths.get(absoluteDirPath));

        String filename = String.format("LAB-%s-%s-%s.pdf", 
                data.getPatientCode(), data.getTestCode(), now.format(fileDateFormatter));
        String absoluteFilePath = Paths.get(absoluteDirPath).resolve(filename).toString();
        String relativeUrlPath = "/" + relativeDir + "/" + filename;

        // Check for PDF attachment to merge
        String attachmentPdfPath = null;
        if (data.getFileUrl() != null && data.getFileUrl().toLowerCase().endsWith(".pdf")) {
            String relativePath = data.getFileUrl().startsWith("/") ? data.getFileUrl().substring(1) : data.getFileUrl();
            File attachmentFile = new File(relativePath);
            if (attachmentFile.exists()) {
                attachmentPdfPath = attachmentFile.getAbsolutePath();
            }
        }

        if (attachmentPdfPath == null) {
            generateMainReport(absoluteFilePath, data);
        } else {
            String tempMainPath = absoluteFilePath + ".main.tmp";
            generateMainReport(tempMainPath, data);
            
            try (PdfDocument destPdf = new PdfDocument(new PdfWriter(absoluteFilePath))) {
                PdfMerger merger = new PdfMerger(destPdf);
                
                try (PdfDocument mainPdf = new PdfDocument(new PdfReader(tempMainPath))) {
                    merger.merge(mainPdf, 1, mainPdf.getNumberOfPages());
                }
                
                try (PdfDocument attachPdf = new PdfDocument(new PdfReader(attachmentPdfPath))) {
                    merger.merge(attachPdf, 1, attachPdf.getNumberOfPages());
                }
            }
            new File(tempMainPath).delete();
        }

        return relativeUrlPath;
    }

    private void generateMainReport(String outputPath, LabPdfReportData data) throws IOException {
        PdfWriter writer = new PdfWriter(outputPath);
        PdfDocument pdf = new PdfDocument(writer);
        Document document = new Document(pdf, PageSize.A4);
        document.setMargins(36, 36, 36, 36);

        // --- 1. PREMIUM HEADER ---
        Table headerTable = new Table(UnitValue.createPercentArray(new float[]{70, 30})).useAllAvailableWidth();
        
        // Left Side: Lab Details
        Cell labDetails = new Cell().setBorder(Border.NO_BORDER);
        labDetails.add(new Paragraph("FAITE-TECH LABORATORY")
                .setFontSize(22).setBold().setFontColor(new DeviceRgb(0, 102, 204)).setMarginBottom(0));
        labDetails.add(new Paragraph("Accurate | Caring | Instant")
                .setFontSize(10).setItalic().setMarginBottom(5));
        labDetails.add(new Paragraph("ADDRESS_LINE_1, ADDRESS_LINE_2, CITY, POSTAL_CODE")
                .setFontSize(9).setFontColor(ColorConstants.GRAY));
        headerTable.addCell(labDetails);

        // Right Side: Contact Info
        Cell contactInfo = new Cell().setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.RIGHT);
        contactInfo.add(new Paragraph("Phone: MOBILE_NUMBER").setFontSize(10));
        contactInfo.add(new Paragraph("Email: EMAIL_ADDRESS").setFontSize(10));
        headerTable.addCell(contactInfo);
        
        document.add(headerTable);

        // Blue Divider Bar
        Table blueBar = new Table(1).useAllAvailableWidth().setHeight(3f).setBackgroundColor(new DeviceRgb(0, 102, 204)).setMarginTop(5).setMarginBottom(10);
        document.add(blueBar);

        // --- 2. PATIENT INFORMATION GRID ---
        Table patientGrid = new Table(UnitValue.createPercentArray(new float[]{40, 30, 30})).useAllAvailableWidth().setMarginBottom(10);
        
        // Col 1: Basic Info
        Cell pCol1 = new Cell().setBorder(Border.NO_BORDER);
        pCol1.add(new Paragraph(data.getPatientName()).setFontSize(16).setBold().setMarginBottom(2));
        pCol1.add(new Paragraph("Age/Sex: " + (data.getPatientAge() != null ? data.getPatientAge() : "N/A") + " / " + (data.getPatientGender() != null ? data.getPatientGender() : "N/A")).setFontSize(10));
        pCol1.add(new Paragraph("PID: " + data.getPatientCode()).setFontSize(10));
        patientGrid.addCell(pCol1);

        // Col 2: Sample Info
        Cell pCol2 = new Cell().setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.CENTER);
        pCol2.add(new Paragraph("Sample Collected At:").setFontSize(9).setBold());
        pCol2.add(new Paragraph("HOSPITAL_COLLECTION_CENTER").setFontSize(9));
        pCol2.add(new Paragraph("Ref. By: Dr. " + data.getDoctorName()).setFontSize(10).setBold().setMarginTop(5));
        patientGrid.addCell(pCol2);

        // Col 3: Dates and Barcode
        Cell pCol3 = new Cell().setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.RIGHT);
        if (data.getBarcode() != null) {
            pCol3.add(new Paragraph(data.getBarcode()).setFontSize(8).setFontColor(new DeviceRgb(0, 102, 204)));
        }
        pCol3.add(new Paragraph("Registered: " + data.getGeneratedAt().toLocalDate()).setFontSize(9));
        pCol3.add(new Paragraph("Reported: " + data.getGeneratedAt().format(DateTimeFormatter.ofPattern("dd MMM yyyy HH:mm"))).setFontSize(9));
        patientGrid.addCell(pCol3);
        
        document.add(patientGrid);

        // --- 3. TEST CATEGORY BAR (BLACK) ---
        Paragraph testHeader = new Paragraph(data.getTestName().toUpperCase())
                .setBackgroundColor(ColorConstants.BLACK)
                .setFontColor(ColorConstants.WHITE)
                .setTextAlignment(TextAlignment.CENTER)
                .setPadding(5)
                .setBold()
                .setFontSize(12)
                .setMarginBottom(15);
        document.add(testHeader);

        // --- 4. RESULTS SECTION ---
        addResultsSection(document, data);
        addFooter(document, data);

        document.close();
    }

    private void addResultsSection(Document document, LabPdfReportData data) {
        String type = data.getResultType() != null ? data.getResultType() : "NUMERIC";
        if (type.equals("NUMERIC") || type.equals("MULTIPLE_NUMERIC")) {
            document.add(new Paragraph("Primary Sample Type: " + (data.getSampleType() != null ? data.getSampleType() : "N/A"))
                    .setFontSize(10).setItalic().setMarginBottom(5));

            Table table = new Table(UnitValue.createPercentArray(new float[]{3, 2, 2, 3, 2})).useAllAvailableWidth();
            table.setFontSize(10);
            
            // Header
            table.addHeaderCell(new Cell().add(new Paragraph("Investigation").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
            table.addHeaderCell(new Cell().add(new Paragraph("Result").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
            table.addHeaderCell(new Cell().add(new Paragraph("Unit").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
            table.addHeaderCell(new Cell().add(new Paragraph("Reference Value").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
            table.addHeaderCell(new Cell().add(new Paragraph("Flag").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));

            List<ResultRowData> rows = data.getResultRows();
            if (rows != null) {
                int count = 0;
                int abnormalCount = 0;
                for (ResultRowData row : rows) {
                    com.itextpdf.kernel.colors.Color bgColor = (count % 2 == 1) ? ALT_ROW_GRAY : ColorConstants.WHITE;
                    table.addCell(new Cell().add(new Paragraph(row.getParameterName())).setBackgroundColor(bgColor));
                    
                    Paragraph valPara = new Paragraph(row.getValue());
                    if ("HIGH".equalsIgnoreCase(row.getFlag()) || "LOW".equalsIgnoreCase(row.getFlag())) {
                        valPara.setFontColor(RED).setBold();
                    }
                    table.addCell(new Cell().add(valPara).setBackgroundColor(bgColor));
                    table.addCell(new Cell().add(new Paragraph(row.getUnit())).setBackgroundColor(bgColor));
                    table.addCell(new Cell().add(new Paragraph(row.getRefRange())).setBackgroundColor(bgColor));
                    
                    Paragraph flagPara = new Paragraph();
                    if ("HIGH".equalsIgnoreCase(row.getFlag())) {
                        flagPara.add(new Text("↑ HIGH").setFontColor(RED).setBold());
                        abnormalCount++;
                    } else if ("LOW".equalsIgnoreCase(row.getFlag())) {
                        flagPara.add(new Text("↓ LOW").setFontColor(RED).setBold());
                        abnormalCount++;
                    } else {
                        flagPara.add(new Text("✓ NORMAL").setFontColor(GREEN));
                    }
                    table.addCell(new Cell().add(flagPara).setBackgroundColor(bgColor));
                    count++;
                }
                document.add(table);

                if (type.equals("MULTIPLE_NUMERIC")) {
                    document.add(new Paragraph("Summary: " + abnormalCount + " of " + rows.size() + " parameters outside normal range")
                            .setFontSize(8)
                            .setFontColor(ColorConstants.GRAY)
                            .setMarginTop(5));
                    
                    // Special case for Dengue Panel Interpretation
                    if ("DEN014".equalsIgnoreCase(data.getTestCode())) {
                        addDengueInterpretationTable(document);
                    }
                }
            }
        } else if (type.equals("POSITIVE_NEGATIVE")) {
            Table table = new Table(UnitValue.createPercentArray(new float[]{1, 1})).useAllAvailableWidth();
            table.setFontSize(10);
            table.addCell(new Cell().add(new Paragraph("Test").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
            table.addCell(new Cell().add(new Paragraph("Result").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
            
            // Check if multi-analyte (Dengue) via resultRows or single via resultValue
            if (data.getResultRows() != null && !data.getResultRows().isEmpty()) {
                for (ResultRowData row : data.getResultRows()) {
                    table.addCell(new Cell().add(new Paragraph(row.getParameterName())));
                    table.addCell(createStatusCell(row.getValue()));
                }
            } else {
                table.addCell(new Cell().add(new Paragraph(data.getTestName())));
                table.addCell(createStatusCell(data.getPositiveNegativeResult()));
            }
            document.add(table);

            if (data.getCtValue() != null) {
                document.add(new Paragraph("Ct Value: " + data.getCtValue()).setFontSize(10).setMarginTop(5));
            }
        } else if (type.equals("SENSITIVITY_TABLE")) {
            document.add(new Paragraph().add(new Text("Organism: ").setBold()).add(data.getOrganism() != null ? data.getOrganism() : "No Growth"));
            if (data.getOrganism() != null && !data.getOrganism().isEmpty()) {
                document.add(new Paragraph().add(new Text("Colony Count: ").setBold()).add(data.getColonyCount() + " CFU/mL"));
                
                Table table = new Table(UnitValue.createPercentArray(new float[]{4, 2, 2, 2})).useAllAvailableWidth();
                table.setFontSize(10).setMarginTop(10);
                table.addCell(new Cell().add(new Paragraph("Antibiotic").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
                table.addCell(new Cell().add(new Paragraph("Sensitive").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY).setTextAlignment(TextAlignment.CENTER));
                table.addCell(new Cell().add(new Paragraph("Intermediate").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY).setTextAlignment(TextAlignment.CENTER));
                table.addCell(new Cell().add(new Paragraph("Resistant").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY).setTextAlignment(TextAlignment.CENTER));

                // Sensitivity data expected as JSON array or already processed into ResultRowData
                if (data.getResultRows() != null) {
                    for (ResultRowData row : data.getResultRows()) {
                        String val = row.getValue() != null ? row.getValue().toUpperCase().trim() : "";
                        table.addCell(new Cell().add(new Paragraph(row.getParameterName())));
                        
                        // Sensitive Column
                        table.addCell(new Cell().add(new Paragraph(val.equals("S") ? "S" : ""))
                                .setTextAlignment(TextAlignment.CENTER).setFontColor(ColorConstants.BLACK).setBold());
                        
                        // Intermediate Column
                        table.addCell(new Cell().add(new Paragraph(val.equals("I") ? "I" : ""))
                                .setTextAlignment(TextAlignment.CENTER).setFontColor(ColorConstants.BLACK).setBold());
                        
                        // Resistant Column
                        table.addCell(new Cell().add(new Paragraph(val.equals("R") ? "R" : ""))
                                .setTextAlignment(TextAlignment.CENTER).setFontColor(ColorConstants.BLACK).setBold());
                    }
                }
                document.add(table);
                document.add(new Paragraph().add(new Text("Interpretation: ").setBold()).add(data.getInterpretation()).setMarginTop(10).setFontSize(10));
            }
        } else if (type.equals("STRUCTURED_TEXT")) {
            if (data.getTestCode() != null && data.getTestCode().equals("STC012")) { // Stool
                Table table = new Table(UnitValue.createPercentArray(new float[]{1, 1})).useAllAvailableWidth();
                table.setFontSize(10);
                table.addCell(new Cell().add(new Paragraph("Finding").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
                table.addCell(new Cell().add(new Paragraph("Result").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
                
                if (data.getResultRows() != null) {
                    for (ResultRowData row : data.getResultRows()) {
                        table.addCell(new Cell().add(new Paragraph(row.getParameterName())));
                        table.addCell(createStatusCell(row.getValue()));
                    }
                }
                document.add(table);
            } else { // Pap Smear or other
                document.add(new Paragraph().add(new Text("Bethesda Classification: ").setBold()).add(data.getValueText() != null ? data.getValueText() : "N/A").setFontSize(11));
                document.add(new Paragraph().add(new Text("Specimen Adequacy: ").setBold()).add(data.getDiagnosisSummary() != null ? data.getDiagnosisSummary() : "N/A").setFontSize(10));
                document.add(new Paragraph().add(new Text("Comments: ").setBold()).add(data.getInterpretation() != null ? data.getInterpretation() : "None").setFontSize(10));
            }
        } else { // FILE / TEXT_REPORT / TEXT
            document.add(new Paragraph("Diagnosis Summary:").setBold().setFontSize(11));
            String summary = data.getDiagnosisSummary() != null ? data.getDiagnosisSummary() : data.getValueText();
            document.add(new Paragraph(summary != null ? summary : "No summary provided")
                    .setFontSize(10).setMarginTop(5));
            
            if (data.getFileUrl() != null && !data.getFileUrl().isEmpty()) {
                try {
                    // fileUrl is e.g. /uploads/lab/uuid_filename.jpg
                    String relativePath = data.getFileUrl().startsWith("/") ? data.getFileUrl().substring(1) : data.getFileUrl();
                    // If it's /uploads/lab/..., and baseUploadDir is "uploads", we might need to handle the overlap.
                    // Actually, LabPortalService uses Paths.get(uploadDir).resolve(fileName) where uploadDir is Backend/uploads/lab
                    // and result.setFileUrl("/uploads/lab/" + fileName);
                    
                    // Let's try to resolve it from the root:
                    File imageFile = new File(relativePath);
                    if (imageFile.exists()) {
                        String lower = relativePath.toLowerCase();
                        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png")) {
                            Image img = new Image(ImageDataFactory.create(imageFile.getAbsolutePath()));
                            img.setMaxWidth(UnitValue.createPercentValue(80));
                            img.setHorizontalAlignment(HorizontalAlignment.CENTER);
                            document.add(new Paragraph("Clinical Attachment:").setBold().setFontSize(9).setMarginTop(15));
                            document.add(img);
                        } else if (lower.endsWith(".pdf")) {
                            document.add(new Paragraph("Full pathology report available as separate PDF attachment.")
                                    .setItalic().setFontSize(9).setFontColor(ColorConstants.GRAY).setMarginTop(10));
                        }
                    }
                } catch (Exception e) {
                    document.add(new Paragraph("Attachment link: " + data.getFileUrl())
                            .setFontSize(8).setFontColor(ColorConstants.GRAY).setMarginTop(5));
                }
            }
        }
    }

    private void addDengueInterpretationTable(Document document) {
        document.add(new Paragraph("Interpretation :").setBold().setFontSize(10).setMarginTop(15));
        
        float[] columnWidths = {20, 30, 50};
        Table table = new Table(UnitValue.createPercentArray(columnWidths)).useAllAvailableWidth();
        table.setFontSize(8);
        
        // Header
        table.addHeaderCell(new Cell().add(new Paragraph("ANTIBODY").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
        table.addHeaderCell(new Cell().add(new Paragraph("RESULT IN INDEX").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
        table.addHeaderCell(new Cell().add(new Paragraph("REMARKS").setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
        
        // IgG Section
        table.addCell(new Cell(3, 1).add(new Paragraph("IgG").setBold()).setVerticalAlignment(VerticalAlignment.MIDDLE).setTextAlignment(TextAlignment.CENTER));
        table.addCell(new Cell().add(new Paragraph("Negative (< 1.80)")));
        table.addCell(new Cell().add(new Paragraph("No detectable IgG antibody indicating a presumptive evidence that the patients does not have secondary Dengue infection.")));
        
        table.addCell(new Cell().add(new Paragraph("Equivocal (1.80 - 2.20)")));
        table.addCell(new Cell().add(new Paragraph("Retesting advised.")));
        
        table.addCell(new Cell().add(new Paragraph("Positive (> 2.20)")));
        table.addCell(new Cell().add(new Paragraph("IgG antibody detected indicating presumptive evidence that the patient has been recently exposed to/or currently infected with dengue virus")));
        
        // IgM Section
        table.addCell(new Cell(3, 1).add(new Paragraph("IgM").setBold()).setVerticalAlignment(VerticalAlignment.MIDDLE).setTextAlignment(TextAlignment.CENTER));
        table.addCell(new Cell().add(new Paragraph("Negative (< 0.90)")));
        table.addCell(new Cell().add(new Paragraph("No detectable IgM antibody. Result does not rule out Dengue infection. Additional sample to be tested after 7-14 days if infection is suspected.")));
        
        table.addCell(new Cell().add(new Paragraph("Equivocal (0.90 - 1.10)")));
        table.addCell(new Cell().add(new Paragraph("Retesting advised.")));
        
        table.addCell(new Cell().add(new Paragraph("Positive (> 1.10)")));
        table.addCell(new Cell().add(new Paragraph("IgM antibody detected. Suggestive of Primary / Secondary Dengue infection.")));
        
        document.add(table);
    }

    private Cell createStatusCell(String value) {
        Paragraph p = new Paragraph();
        String safeValue = (value == null) ? "" : value;
        if ("POSITIVE".equalsIgnoreCase(safeValue)) p.add(new Text("POSITIVE").setBold().setFontColor(RED));
        else if ("NEGATIVE".equalsIgnoreCase(safeValue)) p.add(new Text("NEGATIVE").setBold().setFontColor(GREEN));
        else if ("BORDERLINE".equalsIgnoreCase(safeValue)) p.add(new Text("BORDERLINE").setBold().setFontColor(ORANGE));
        else if ("NOT_EXAMINED".equalsIgnoreCase(safeValue)) p.add(new Text("NOT EXAMINED").setItalic().setFontColor(ColorConstants.GRAY));
        else p.add(new Text(safeValue));
        return new Cell().add(p);
    }


    private void addFooter(Document document, LabPdfReportData data) {
        float margin = 36;
        float width = PageSize.A4.getWidth() - (2 * margin);
        float bottomY = 20; // Starting from bottom
        
        // 1. Disclaimer
        Paragraph disclaimer = new Paragraph("This is a computer-generated report. Verify with authorized personnel.")
                .setFontSize(8)
                .setItalic()
                .setFontColor(ColorConstants.GRAY)
                .setTextAlignment(TextAlignment.CENTER)
                .setFixedPosition(margin, bottomY, width);
        document.add(disclaimer);
        
        // 2. Info Table
        Table footerTable = new Table(UnitValue.createPercentArray(new float[]{1, 1, 1})).useAllAvailableWidth();
        footerTable.setFontSize(9).setFontColor(ColorConstants.DARK_GRAY);
        
        footerTable.addCell(new Cell().add(new Paragraph("Reported by: " + (data.getTechnicianName() != null ? data.getTechnicianName() : "Technician")))
                .setBorder(Border.NO_BORDER));
        
        footerTable.addCell(new Cell().add(new Paragraph("Verified by: Pathologist"))
                .setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.CENTER));
        
        footerTable.addCell(new Cell().add(new Paragraph("Date: " + data.getGeneratedAt().format(DateTimeFormatter.ofPattern("dd-MMM-yyyy"))))
                .setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.RIGHT));
        
        footerTable.setFixedPosition(margin, bottomY + 15, width);
        document.add(footerTable);
        
        // 3. Line Divider
        LineSeparator line = new LineSeparator(new SolidLine(1));
        line.setFixedPosition(margin, bottomY + 35, width);
        document.add(line);
    }
}
