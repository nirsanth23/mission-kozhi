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
import org.springframework.transaction.annotation.Transactional;

import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordPolicyRepository policyRepository;
    private final AdminNotificationRepository notificationRepository;
    private final com.hms.Backend.login.repository.StaffSessionRepository staffSessionRepository;

    // Change user password and validate against active policy
    @Transactional
    public void changePassword(String username, String currentPassword, String newPassword) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Verify the provided current password matches
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new RuntimeException("Current password does not match");
        }

        // Reject if new password is the same as the current password
        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw new RuntimeException("New password must be different from your current password");
        }

        // Fetch the active password policy for validation
        java.util.List<PasswordPolicy> policies = policyRepository.findByActive(true);
        PasswordPolicy policy = policies.isEmpty() ? new PasswordPolicy() : policies.get(0);

        validatePassword(newPassword, policy);

        // Update password and remove first login flag
        user.setPassword(passwordEncoder.encode(newPassword));
        user.setFirstLogin(false);
        userRepository.save(user);

        // Invalidate existing sessions
        staffSessionRepository.deleteByUserId(user.getId());

        // Create an admin notification for the password change
        createPasswordChangeNotification(user);

        log.info("Password successfully changed for user: {}", username);
    }

    // Validate password complexity against the provided policy
    public void validatePassword(String password, PasswordPolicy policy) {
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

    // Save an admin notification when a password is changed
    private void createPasswordChangeNotification(User user) {
        try {
            AdminNotification notification = new AdminNotification();
            notification.setTitle("User Password Updated");
            notification.setMessage(
                    user.getFullName() + " (" + user.getUsername() + ") has updated their system-generated password.");
            notification.setType("PASSWORD_CHANGE");
            notification.setRelatedUserId(user.getUsername());
            notificationRepository.save(notification);
        } catch (Exception e) {
            log.error("Failed to create password-change notification", e);
        }
    }
}
