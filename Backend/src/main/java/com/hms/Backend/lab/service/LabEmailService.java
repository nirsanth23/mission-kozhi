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
            String logoSrc = com.hms.Backend.util.EmailLogoUtil.getLogoDataUri();
            String htmlBody = """
                <!DOCTYPE html>
                <html>
                <head><meta charset="UTF-8"></head>
                <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
                  <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 0;">
                    <tr><td align="center">
                      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.07);">
                        <!-- Header -->
                        <tr>
                          <td style="background:linear-gradient(135deg,#061E8A 0%%,#0a2fa0 100%%);padding:32px 40px;text-align:center;">
                            <img src="%s" alt="Healing Nest Care Logo" style="width: 80px; height: auto; margin-bottom: 12px; background: white; padding: 8px; border-radius: 12px;" />
                            <h1 style="color:#ffffff;margin:0;font-size:22px;font-weight:700;letter-spacing:-0.5px;">Healing Nest Care</h1>
                            <p style="color:rgba(255,255,255,0.7);margin:6px 0 0;font-size:13px;">Hospital Management System</p>
                          </td>
                        </tr>
                        <!-- Body -->
                        <tr>
                          <td style="padding:40px;">
                            <h2 style="color:#0f172a;font-size:20px;margin:0 0 8px;">Your Lab Report is Ready</h2>
                            <p style="color:#64748b;font-size:15px;margin:0 0 20px;">Dear %s,</p>
                            <p style="color:#475569;font-size:15px;line-height:1.7;margin:0 0 32px;">
                              Your lab test result for <strong>%s</strong> has been completed and validated by our medical team.
                              <br><br>
                              Please find your report attached to this email. If you have any questions, please contact our lab department.
                            </p>
                          </td>
                        </tr>
                        <!-- Footer -->
                        <tr>
                          <td style="background:#f8fafc;padding:20px 40px;border-top:1px solid #e2e8f0;text-align:center;">
                            <p style="color:#94a3b8;font-size:12px;margin:0;">&copy; 2026 Healing Nest Care. All rights reserved.</p>
                          </td>
                        </tr>
                      </table>
                    </td></tr>
                  </table>
                </body>
                </html>
                """.formatted(logoSrc, patientName, testName);

            helper.setText(htmlBody, true);
            
            // Embed the logo inline
            try {
                helper.addInline("logoImage", new org.springframework.core.io.ClassPathResource("static/healing_nest_logo.png"));
            } catch (Exception ignored) {}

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
