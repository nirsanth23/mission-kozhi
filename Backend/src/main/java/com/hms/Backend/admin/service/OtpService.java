package com.hms.Backend.admin.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;

@Service
public class OtpService {

  @Autowired
  private JavaMailSender mailSender;

  @Value("${spring.mail.username}")
  private String senderEmail;

  // Temporary memory storage for OTPs: map of Email -> OTP Code
  private final Map<String, String> otpStorage = new ConcurrentHashMap<>();

  public void generateAndSendOtp(String email) {
    // Generate a 6-digit OTP
    String otp = String.format("%06d", new Random().nextInt(999999));

    // Save to our temporary memory storage
    otpStorage.put(email, otp);

    // Send the email
    SimpleMailMessage message = new SimpleMailMessage();
    message.setFrom(senderEmail);
    message.setTo(email);
    message.setSubject("HMS - Verification Code");
    message.setText("Your Hospital Management System verification code is: " + otp
        + "\n\nPlease enter this code to complete registration.");

    try {
      mailSender.send(message);
    } catch (Exception e) {
      System.err.println("Failed to send OTP email to " + email + ". (SMTP may be down). The OTP is: " + otp);
      e.printStackTrace();
      throw new RuntimeException("Email delivery failed: " + e.getMessage(), e);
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
