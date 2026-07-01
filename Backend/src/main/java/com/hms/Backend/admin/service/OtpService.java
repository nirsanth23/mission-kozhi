package com.hms.Backend.admin.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class OtpService {

  @Autowired
  private JavaMailSender mailSender;

  // Temporary memory storage for OTPs: map of Email -> OTP Code
  private final Map<String, String> otpStorage = new ConcurrentHashMap<>();

  public void generateAndSendOtp(String email) {
    // Generate a 6-digit OTP
    String otp = String.format("%06d", new Random().nextInt(999999));

    // Save to our temporary memory storage
    otpStorage.put(email, otp);

    // Send the email
    SimpleMailMessage message = new SimpleMailMessage();
    message.setTo(email);
    message.setSubject("HMS - Verification Code");
    message.setText("Your Hospital Management System verification code is: " + otp
        + "\n\nPlease enter this code to complete registration.");

    try {
      mailSender.send(message);
      System.out.println("📬 OTP sent successfully to " + email);
    } catch (Exception e) {
      System.err.println("⚠️ Failed to send OTP email to " + email + ": " + e.getMessage());
      System.out.println("🗝️ [DEVELOPMENT MODE] Generated OTP for " + email + " is: " + otp);
    }
  }
  //Verify otp
  public boolean verifyOtp(String email, String otp) {
    String savedOtp = otpStorage.get(email);

    if (savedOtp != null && savedOtp.equals(otp)) {
      // Once verified successfully, remove it so it can't be used again
      otpStorage.remove(email);
      return true;
    }
    return false;
  }
}
