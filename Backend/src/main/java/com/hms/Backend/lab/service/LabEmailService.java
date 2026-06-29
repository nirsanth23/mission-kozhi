package com.hms.Backend.lab.service;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.File;

@Service
@RequiredArgsConstructor
public class LabEmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    /**
     * Sends the lab report PDF as an email attachment to the patient.
     * Email failure is non-blocking — wrapped in try/catch, error is logged only.
     */
    public void sendLabReportToPatient(String toEmail, String patientName,
                                        String testName, String pdfAbsolutePath) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true);
            helper.setFrom(fromEmail);
            helper.setTo(toEmail);
            helper.setSubject("Your Lab Report is Ready — " + testName);
            helper.setText(
                "<div style='font-family:Arial,sans-serif;padding:20px;'>" +
                "<h2 style='color:#061E8A;margin-bottom:8px;'>HealingNestCare</h2>" +
                "<p style='color:#555;'>Dear " + patientName + ",</p>" +
                "<p style='color:#555;'>Your lab test result for <strong>" + testName +
                "</strong> has been completed and validated by our medical team.</p>" +
                "<p style='color:#555;'>Please find your report attached to this email.</p>" +
                "<p style='color:#555;'>If you have any questions, please contact our lab department.</p>" +
                "<br/><hr style='border:none;border-top:1px solid #eee;'/>" +
                "<p style='color:#888;font-size:12px;'>HealingNestCare Hospital Management System</p>" +
                "</div>",
                true
            );

            // Attach the PDF if it exists on disk
            File pdfFile = new File(pdfAbsolutePath);
            if (pdfFile.exists()) {
                helper.addAttachment(
                    "LabReport_" + testName.replace(" ", "_") + ".pdf",
                    new org.springframework.core.io.FileSystemResource(pdfFile)
                );
            }

            mailSender.send(message);
        } catch (Exception e) {
            // Email failure must never block validation — log and continue
            System.err.println("[LabEmailService] Failed to send lab report email to "
                    + toEmail + ": " + e.getMessage());
        }
    }
}
