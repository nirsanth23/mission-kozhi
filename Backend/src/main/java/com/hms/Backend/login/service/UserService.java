package com.hms.Backend.login.service;

import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.model.PasswordPolicy;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import com.hms.Backend.admin.repository.PasswordPolicyRepository;
import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordPolicyRepository policyRepository;
    private final AdminNotificationRepository notificationRepository;

    public void changePassword(String username, String currentPassword, String newPassword) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // 1. Verify current password
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new RuntimeException("Current password does not match");
        }

        // 2. Fetch and Validate against Policy
        java.util.List<PasswordPolicy> policies = policyRepository.findByActive(true);
        PasswordPolicy policy = policies.isEmpty() ? new PasswordPolicy() : policies.get(0);

        validatePassword(newPassword, policy);

        // 3. Update Password
        user.setPassword(passwordEncoder.encode(newPassword));
        user.setFirstLogin(false);
        userRepository.save(user);

        // 4. Notify Admin
        createPasswordChangeNotification(user);
        
        log.info("Password successfully changed for user: {}", username);
    }

    private void validatePassword(String password, PasswordPolicy policy) {
        if (password.length() < policy.getMinLength()) {
            throw new RuntimeException("Password must be at least " + policy.getMinLength() + " characters long");
        }

        if (policy.isRequireUppercase() && !Pattern.compile("[A-Z]").matcher(password).find()) {
            throw new RuntimeException("Password must contain at least one uppercase letter");
        }

        if (policy.isRequireLowercase() && !Pattern.compile("[a-z]").matcher(password).find()) {
            throw new RuntimeException("Password must contain at least one lowercase letter");
        }

        if (policy.isRequireNumbers() && !Pattern.compile("[0-9]").matcher(password).find()) {
            throw new RuntimeException("Password must contain at least one number");
        }

        if (policy.isRequireSpecialChars() && !Pattern.compile("[!@#$%^&*(),.?\":{}|<>]").matcher(password).find()) {
            throw new RuntimeException("Password must contain at least one special character");
        }
    }

    private void createPasswordChangeNotification(User user) {
        try {
            AdminNotification notification = new AdminNotification();
            notification.setTitle("User Password Updated");
            notification.setMessage(user.getFullName() + " (" + user.getUsername() + ") has updated their system-generated password.");
            notification.setType("PASSWORD_CHANGE");
            notification.setRelatedUserId(user.getUsername());
            notificationRepository.save(notification);
        } catch (Exception e) {
            log.error("Failed to create password-change notification", e);
        }
    }
}
