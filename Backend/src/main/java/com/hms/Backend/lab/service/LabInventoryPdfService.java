package com.hms.Backend.lab.service;

import com.hms.Backend.lab.dto.*;
import com.itextpdf.io.image.ImageDataFactory;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.kernel.pdf.canvas.draw.SolidLine;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.element.*;
import com.itextpdf.layout.properties.HorizontalAlignment;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class LabInventoryPdfService {

    @Value("${app.upload.dir:uploads}")
    private String baseUploadDir;

    private static final DeviceRgb BRAND_BLUE = new DeviceRgb(14, 165, 233);
    private static final DeviceRgb ALT_ROW_GRAY = new DeviceRgb(248, 250, 252);

    public String generateInventoryPdf(LabInventoryPdfRequest data) throws IOException {
        String year = String.valueOf(LocalDateTime.now().getYear());
        String month = String.format("%02d", LocalDateTime.now().getMonthValue());
        String relativeDir = "inventory-reports/" + year + "/" + month;
        String absoluteDirPath = Paths.get(baseUploadDir).resolve(relativeDir).toString();
        Files.createDirectories(Paths.get(absoluteDirPath));

        String filename = String.format("INV-%s-%s.pdf", data.getReportType(), LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss")));
        String absoluteFilePath = Paths.get(absoluteDirPath).resolve(filename).toString();
        String relativeUrlPath = "/" + relativeDir + "/" + filename;

        PdfWriter writer = new PdfWriter(absoluteFilePath);
        PdfDocument pdf = new PdfDocument(writer);
        Document document = new Document(pdf, PageSize.A4);
        document.setMargins(36, 36, 36, 36);

        // --- 1. PREMIUM HEADER WITH LOGO ---
        Table headerTable = new Table(UnitValue.createPercentArray(new float[]{10, 60, 30})).useAllAvailableWidth();
        
        // Logo
        try {
            // Using the logo provided by the user and saved to resources
            String logoPath = "src/main/resources/static/images/hms_logo.png";
            if (Files.exists(Paths.get(logoPath))) {
                Image logo = new Image(ImageDataFactory.create(logoPath)).setWidth(50);
                headerTable.addCell(new Cell().add(logo).setBorder(Border.NO_BORDER).setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.MIDDLE));
            } else {
                headerTable.addCell(new Cell().setBorder(Border.NO_BORDER));
            }
        } catch (Exception e) {
            headerTable.addCell(new Cell().setBorder(Border.NO_BORDER));
        }

        // Lab Details
        Cell labDetails = new Cell().setBorder(Border.NO_BORDER);
        labDetails.add(new Paragraph("FAITE-TECH LABORATORY")
                .setFontSize(22).setBold().setFontColor(BRAND_BLUE).setMarginBottom(0));
        labDetails.add(new Paragraph("Accurate | Caring | Instant")
                .setFontSize(10).setItalic().setMarginBottom(5));
        labDetails.add(new Paragraph("Address")
                .setFontSize(9).setFontColor(ColorConstants.GRAY));
        headerTable.addCell(labDetails);

        // Contact Info
        Cell contactInfo = new Cell().setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.RIGHT);
        contactInfo.add(new Paragraph("Phone: MOBILE_NUMBER").setFontSize(10));
        contactInfo.add(new Paragraph("Email: EMAIL_ADDRESS").setFontSize(10));
        headerTable.addCell(contactInfo);
        
        document.add(headerTable);

        // Blue Divider Bar
        Table blueBar = new Table(1).useAllAvailableWidth().setHeight(3f).setBackgroundColor(BRAND_BLUE).setMarginTop(5).setMarginBottom(10);
        document.add(blueBar);

        // --- 2. REPORT TITLE BAR (BLACK) ---
        Paragraph reportTitle = new Paragraph(data.getReportType().replace("_", " ") + " REPORT")
                .setBackgroundColor(ColorConstants.BLACK)
                .setFontColor(ColorConstants.WHITE)
                .setTextAlignment(TextAlignment.CENTER)
                .setPadding(5)
                .setBold()
                .setFontSize(14)
                .setMarginBottom(5);
        document.add(reportTitle);

        // Date Range
        String period = "";
        if (data.getFromDate() != null && data.getToDate() != null) {
            period = "Period: " + data.getFromDate() + " to " + data.getToDate();
        } else {
            period = "Report Date: " + LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd-MMM-yyyy HH:mm"));
        }
        document.add(new Paragraph(period)
                .setFontSize(10)
                .setTextAlignment(TextAlignment.CENTER)
                .setMarginBottom(15));

        // --- 3. TABLES (BLACK & WHITE) ---
        if ("CONSUMPTION".equalsIgnoreCase(data.getReportType())) {
            addConsumptionTable(document, data.getConsumptionItems());
        } else if ("LOW_STOCK".equalsIgnoreCase(data.getReportType())) {
            addInventoryTable(document, data.getLowStockItems(), "Low Stock Items");
        } else if ("EXPIRY".equalsIgnoreCase(data.getReportType())) {
            addInventoryTable(document, data.getExpiryItems(), "Expiring Items");
        }

        // --- 4. FOOTER ---
        addFooter(document, data.getTechnicianName());

        document.close();
        return relativeUrlPath;
    }

    private void addConsumptionTable(Document document, List<ConsumptionReportDto.ItemConsumptionDto> items) {
        if (items == null || items.isEmpty()) {
            document.add(new Paragraph("No consumption data found for this period.").setFontSize(10).setItalic());
            return;
        }

        Table table = new Table(UnitValue.createPercentArray(new float[]{30, 10, 15, 15, 15, 15})).useAllAvailableWidth();
        table.setFontSize(9);

        // Headers
        String[] headers = {"Item Name", "Unit", "Opening", "Added", "Consumed", "Closing"};
        for (String h : headers) {
            table.addHeaderCell(new Cell().add(new Paragraph(h).setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
        }

        int count = 0;
        for (ConsumptionReportDto.ItemConsumptionDto item : items) {
            com.itextpdf.kernel.colors.Color bgColor = (count % 2 == 1) ? ALT_ROW_GRAY : ColorConstants.WHITE;
            table.addCell(new Cell().add(new Paragraph(item.getItemName())).setBackgroundColor(bgColor));
            table.addCell(new Cell().add(new Paragraph(item.getUnit())).setBackgroundColor(bgColor));
            table.addCell(new Cell().add(new Paragraph(item.getOpeningQuantity().toString())).setBackgroundColor(bgColor));
            table.addCell(new Cell().add(new Paragraph(item.getAddedQuantity().toString())).setBackgroundColor(bgColor));
            table.addCell(new Cell().add(new Paragraph(item.getConsumedQuantity().toString())).setBackgroundColor(bgColor));
            table.addCell(new Cell().add(new Paragraph(item.getClosingQuantity().toString())).setBackgroundColor(bgColor));
            count++;
        }
        document.add(table);
    }

    private void addInventoryTable(Document document, List<LabInventoryItemDto> items, String title) {
        if (items == null || items.isEmpty()) {
            document.add(new Paragraph("No items found.").setFontSize(10).setItalic());
            return;
        }

        Table table = new Table(UnitValue.createPercentArray(new float[]{40, 20, 20, 20})).useAllAvailableWidth();
        table.setFontSize(9);

        // Headers
        String[] headers = {"Item Name", "Current Stock", "Batch Number", "Expiry Date"};
        for (String h : headers) {
            table.addHeaderCell(new Cell().add(new Paragraph(h).setBold()).setBackgroundColor(ColorConstants.LIGHT_GRAY));
        }

        int count = 0;
        for (LabInventoryItemDto item : items) {
            com.itextpdf.kernel.colors.Color bgColor = (count % 2 == 1) ? ALT_ROW_GRAY : ColorConstants.WHITE;
            table.addCell(new Cell().add(new Paragraph(item.getItemName())).setBackgroundColor(bgColor));
            table.addCell(new Cell().add(new Paragraph(item.getCurrentQuantity() + " " + item.getUnit())).setBackgroundColor(bgColor));
            table.addCell(new Cell().add(new Paragraph(item.getBatchNumber())).setBackgroundColor(bgColor));
            table.addCell(new Cell().add(new Paragraph(item.getExpiryDate() != null ? item.getExpiryDate().toString() : "N/A")).setBackgroundColor(bgColor));
            count++;
        }
        document.add(table);
    }

    private void addFooter(Document document, String technicianName) {
        float margin = 36;
        float width = PageSize.A4.getWidth() - (2 * margin);
        float bottomY = 20;

        // Line Divider
        LineSeparator line = new LineSeparator(new SolidLine(1));
        line.setFixedPosition(margin, bottomY + 35, width);
        document.add(line);

        // Footer Info
        Table footerTable = new Table(UnitValue.createPercentArray(new float[]{1, 1})).useAllAvailableWidth();
        footerTable.setFontSize(9).setFontColor(ColorConstants.DARK_GRAY);
        
        footerTable.addCell(new Cell().add(new Paragraph("Generated by: " + (technicianName != null ? technicianName : "Lab Technician")))
                .setBorder(Border.NO_BORDER));
        
        footerTable.addCell(new Cell().add(new Paragraph("Date: " + LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd-MMM-yyyy HH:mm"))))
                .setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.RIGHT));
        
        footerTable.setFixedPosition(margin, bottomY + 15, width);
        document.add(footerTable);

        Paragraph disclaimer = new Paragraph("FAITE-TECH Hospital Management System - Inventory Report")
                .setFontSize(8)
                .setItalic()
                .setFontColor(ColorConstants.GRAY)
                .setTextAlignment(TextAlignment.CENTER)
                .setFixedPosition(margin, bottomY, width);
        document.add(disclaimer);
    }
}
