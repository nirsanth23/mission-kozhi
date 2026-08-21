package com.hms.Backend.admin.service;

import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;
import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Value;

@Service
public class OtpService {

  @Autowired
  private JavaMailSender mailSender;

  @Value("${spring.mail.username:noreply@healingnestcare.com}")
  private String fromEmail;

  // Temporary memory storage for OTPs: map of Email -> OTP Details
  private final Map<String, OtpDetails> otpStorage = new ConcurrentHashMap<>();

  public record OtpDetails(String otp, LocalDateTime expiryTime) {}

  public void generateAndSendOtp(String email) {
    // Generate a 6-digit OTP
    String otp = String.format("%06d", new Random().nextInt(999999));

    // Save to our temporary memory storage with a 5-minute expiry
    otpStorage.put(email, new OtpDetails(otp, LocalDateTime.now().plusMinutes(5)));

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
                    <h2 style="color:#0f172a;font-size:20px;margin:0 0 8px;">Verification Code</h2>
                    <p style="color:#64748b;font-size:15px;margin:0 0 20px;">Hello,</p>
                    <p style="color:#475569;font-size:15px;line-height:1.7;margin:0 0 32px;">
                      Your Hospital Management System verification code is: <strong style="font-size:18px;color:#061E8A;">%s</strong>
                      <br><br>
                      Please enter this code to complete registration.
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
        """.formatted(logoSrc, otp);

    try {
      MimeMessage message = mailSender.createMimeMessage();
      MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
      helper.setFrom(fromEmail, "Healing Nest Care");
      helper.setTo(email);
      helper.setSubject("HMS - Verification Code");
      helper.setText(htmlBody, true);
      
      // Embed the logo inline
      try {
        helper.addInline("logoImage", new org.springframework.core.io.ClassPathResource("static/healing_nest_logo.png"));
      } catch (Exception ignored) {}

      mailSender.send(message);
    } catch (Exception e) {
      System.err.println("Failed to send OTP email to " + email + ". (SMTP may be down). The OTP is: " + otp);
      e.printStackTrace();
      throw new RuntimeException("Email delivery failed: " + e.getMessage(), e);
    }
  }
  //Verify otp
  public boolean verifyOtp(String email, String otp) {
    OtpDetails details = otpStorage.get(email);

    if (details != null && details.otp().equals(otp)) {
      if (LocalDateTime.now().isAfter(details.expiryTime())) {
        otpStorage.remove(email); // Clean up expired OTP
        return false;
      }
      // Once verified successfully, remove it so it can't be used again
      otpStorage.remove(email);
      return true;
    }
    return false;
  }
}
