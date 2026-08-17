package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.PasswordPolicy;
import com.hms.Backend.admin.repository.PasswordPolicyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/security/policy")
public class AdminSecurityController {

    @Autowired
    private PasswordPolicyRepository policyRepository;

    @GetMapping
    public ResponseEntity<PasswordPolicy> getPolicy() {
        java.util.List<PasswordPolicy> policies = policyRepository.findByActive(true);
        PasswordPolicy policy;
        if (policies.isEmpty()) {
            policy = new PasswordPolicy();
            policy = policyRepository.save(policy);
        } else {
            policy = policies.get(0);
        }
        return ResponseEntity.ok(policy);
    }

    @PutMapping
    public ResponseEntity<PasswordPolicy> updatePolicy(@RequestBody PasswordPolicy newPolicy) {
        java.util.List<PasswordPolicy> policies = policyRepository.findByActive(true);
        PasswordPolicy existingPolicy;
        if (policies.isEmpty()) {
            existingPolicy = new PasswordPolicy();
        } else {
            existingPolicy = policies.get(0);
        }
        
        existingPolicy.setMinLength(newPolicy.getMinLength());
        existingPolicy.setRequireUppercase(newPolicy.isRequireUppercase());
        existingPolicy.setRequireLowercase(newPolicy.isRequireLowercase());
        existingPolicy.setRequireNumbers(newPolicy.isRequireNumbers());
        existingPolicy.setRequireSpecialChars(newPolicy.isRequireSpecialChars());
        existingPolicy.setSessionTimeoutMinutes(newPolicy.getSessionTimeoutMinutes());
        existingPolicy.setMfaEnabledGlobally(newPolicy.isMfaEnabledGlobally());
        existingPolicy.setMfaEnforcedRoles(newPolicy.getMfaEnforcedRoles());
        existingPolicy.setMfaMethod(newPolicy.getMfaMethod());
        existingPolicy.setMfaCodeExpiryMinutes(newPolicy.getMfaCodeExpiryMinutes());
        existingPolicy.setTrustedDeviceDays(newPolicy.getTrustedDeviceDays());
        
        return ResponseEntity.ok(policyRepository.save(existingPolicy));
    }

}

@RestController
@RequestMapping("/api/admin/security/locked-accounts")
class LockedAccountsController {

    @Autowired
    private com.hms.Backend.login.repository.UserRepository userRepository;

    @GetMapping
    public ResponseEntity<java.util.List<java.util.Map<String, Object>>> getLockedAccounts() {
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        java.util.List<com.hms.Backend.login.model.User> lockedUsers = userRepository.findByLockedUntilAfterOrMfaLockedUntilAfter(now, now);
        java.util.List<java.util.Map<String, Object>> result = new java.util.ArrayList<>();
        for (com.hms.Backend.login.model.User user : lockedUsers) {
            java.util.Map<String, Object> map = new java.util.HashMap<>();
            map.put("id", user.getId());
            map.put("username", user.getUsername());
            map.put("role", user.getRole());
            
            boolean isMfaLocked = user.getMfaLockedUntil() != null && user.getMfaLockedUntil().isAfter(now);
            boolean isPasswordLocked = user.getLockedUntil() != null && user.getLockedUntil().isAfter(now);
            
            map.put("failedLoginAttempts", isMfaLocked && !isPasswordLocked ? user.getMfaFailedAttempts() : user.getFailedLoginAttempts());
            map.put("lockedUntil", isMfaLocked && !isPasswordLocked ? user.getMfaLockedUntil() : user.getLockedUntil());
            map.put("lockType", isMfaLocked && !isPasswordLocked ? "MFA" : "Password");
            
            result.add(map);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/{id}/unlock")
    @com.hms.Backend.admin.annotation.Auditable(action = "UNLOCK", module = "Account Security")
    public ResponseEntity<java.util.Map<String, String>> unlockAccount(@PathVariable Long id) {
        java.util.Optional<com.hms.Backend.login.model.User> optionalUser = userRepository.findById(id);
        if (optionalUser.isPresent()) {
            com.hms.Backend.login.model.User user = optionalUser.get();
            user.setFailedLoginAttempts(0);
            user.setLockedUntil(null);
            user.setMfaFailedAttempts(0);
            user.setMfaLockedUntil(null);
            userRepository.save(user);
            
            java.util.Map<String, String> response = new java.util.HashMap<>();
            response.put("message", "Account unlocked successfully");
            return ResponseEntity.ok(response);
        } else {
            java.util.Map<String, String> error = new java.util.HashMap<>();
            error.put("error", "User not found");
            return ResponseEntity.status(404).body(error);
        }
    }
}

@RestController
@RequestMapping("/api/admin/users")
class AdminUserMfaController {

    @Autowired
    private com.hms.Backend.login.repository.UserRepository userRepository;

    @Autowired
    private com.hms.Backend.login.repository.TrustedDeviceRepository trustedDeviceRepository;

    @PatchMapping("/{username}/mfa")
    @com.hms.Backend.admin.annotation.Auditable(action = "UPDATE", module = "Account Security")
    public ResponseEntity<?> toggleUserMfa(@PathVariable String username, @RequestBody java.util.Map<String, Object> body) {
        java.util.Optional<com.hms.Backend.login.model.User> optionalUser = userRepository.findByUsername(username);
        if (optionalUser.isEmpty()) {
            java.util.Map<String, String> error = new java.util.HashMap<>();
            error.put("error", "User not found");
            return ResponseEntity.status(404).body(error);
        }

        com.hms.Backend.login.model.User user = optionalUser.get();
        Boolean mfaEnabled = (Boolean) body.get("mfaEnabled");
        if (mfaEnabled == null) {
            mfaEnabled = false;
        }
        user.setMfaEnabled(mfaEnabled);
        // If admin disables MFA for this specific user, mark them as exempt from org policy too.
        // If admin re-enables, clear the exemption flag.
        user.setMfaExempt(!mfaEnabled);
        userRepository.save(user);

        java.util.Map<String, Object> response = new java.util.HashMap<>();
        response.put("mfaEnabled", user.isMfaEnabled());
        response.put("mfaExempt", user.isMfaExempt());
        response.put("message", "MFA status updated successfully");
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{username}/trusted-devices")
    public ResponseEntity<?> getAdminTrustedDevices(@PathVariable String username) {
        java.util.Optional<com.hms.Backend.login.model.User> optionalUser = userRepository.findByUsername(username);
        if (optionalUser.isEmpty()) {
            java.util.Map<String, String> error = new java.util.HashMap<>();
            error.put("error", "User not found");
            return ResponseEntity.status(404).body(error);
        }

        java.util.List<com.hms.Backend.login.model.TrustedDevice> devices = trustedDeviceRepository.findByUserId(optionalUser.get().getId());
        java.util.List<java.util.Map<String, Object>> result = new java.util.ArrayList<>();
        for (com.hms.Backend.login.model.TrustedDevice device : devices) {
            java.util.Map<String, Object> map = new java.util.HashMap<>();
            map.put("id", device.getId());
            map.put("userId", device.getUserId());
            map.put("deviceLabel", device.getDeviceLabel());
            map.put("lastUsedIp", device.getLastUsedIp());
            map.put("createdAt", device.getCreatedAt());
            map.put("expiresAt", device.getExpiresAt());
            result.add(map);
        }
        return ResponseEntity.ok(result);
    }

    @DeleteMapping("/{username}/trusted-devices/{deviceId}")
    @org.springframework.transaction.annotation.Transactional
    @com.hms.Backend.admin.annotation.Auditable(action = "DELETE", module = "Account Security")
    public ResponseEntity<?> deleteAdminTrustedDevice(@PathVariable String username, @PathVariable Long deviceId) {
        java.util.Optional<com.hms.Backend.login.model.User> optionalUser = userRepository.findByUsername(username);
        if (optionalUser.isEmpty()) {
            java.util.Map<String, String> error = new java.util.HashMap<>();
            error.put("error", "User not found");
            return ResponseEntity.status(404).body(error);
        }

        Long userId = optionalUser.get().getId();
        java.util.Optional<com.hms.Backend.login.model.TrustedDevice> optionalDevice = trustedDeviceRepository.findById(deviceId);
        if (optionalDevice.isEmpty() || !optionalDevice.get().getUserId().equals(userId)) {
            java.util.Map<String, String> error = new java.util.HashMap<>();
            error.put("error", "Device not found");
            return ResponseEntity.status(404).body(error);
        }

        trustedDeviceRepository.deleteByIdAndUserId(deviceId, userId);
        java.util.Map<String, String> response = new java.util.HashMap<>();
        response.put("message", "Device deleted successfully");
        return ResponseEntity.ok(response);
    }
}

@RestController
@RequestMapping("/api/user/trusted-devices")
class UserTrustedDeviceController {

    @Autowired
    private com.hms.Backend.login.repository.UserRepository userRepository;

    @Autowired
    private com.hms.Backend.login.repository.TrustedDeviceRepository trustedDeviceRepository;

    @GetMapping
    public ResponseEntity<?> getTrustedDevices() {
        String username = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        Object userObj = userRepository.findByUsername(username);
        com.hms.Backend.login.model.User user = null;
        if (userObj instanceof java.util.Optional) {
            java.util.Optional<?> opt = (java.util.Optional<?>) userObj;
            if (opt.isPresent()) {
                user = (com.hms.Backend.login.model.User) opt.get();
            }
        } else if (userObj instanceof com.hms.Backend.login.model.User) {
            user = (com.hms.Backend.login.model.User) userObj;
        }

        if (user == null) {
            java.util.Map<String, String> error = new java.util.HashMap<>();
            error.put("error", "User not found");
            return ResponseEntity.status(404).body(error);
        }

        java.util.List<com.hms.Backend.login.model.TrustedDevice> devices = trustedDeviceRepository.findByUserId(user.getId());
        java.util.List<java.util.Map<String, Object>> result = new java.util.ArrayList<>();
        for (com.hms.Backend.login.model.TrustedDevice device : devices) {
            java.util.Map<String, Object> map = new java.util.HashMap<>();
            map.put("id", device.getId());
            map.put("userId", device.getUserId());
            map.put("deviceLabel", device.getDeviceLabel());
            map.put("lastUsedIp", device.getLastUsedIp());
            map.put("createdAt", device.getCreatedAt());
            map.put("expiresAt", device.getExpiresAt());
            result.add(map);
        }
        return ResponseEntity.ok(result);
    }

    @DeleteMapping("/{deviceId}")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> deleteTrustedDevice(@PathVariable Long deviceId) {
        String username = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        Object userObj = userRepository.findByUsername(username);
        com.hms.Backend.login.model.User user = null;
        if (userObj instanceof java.util.Optional) {
            java.util.Optional<?> opt = (java.util.Optional<?>) userObj;
            if (opt.isPresent()) {
                user = (com.hms.Backend.login.model.User) opt.get();
            }
        } else if (userObj instanceof com.hms.Backend.login.model.User) {
            user = (com.hms.Backend.login.model.User) userObj;
        }

        if (user == null) {
            java.util.Map<String, String> error = new java.util.HashMap<>();
            error.put("error", "User not found");
            return ResponseEntity.status(404).body(error);
        }

        java.util.Optional<com.hms.Backend.login.model.TrustedDevice> optionalDevice = trustedDeviceRepository.findById(deviceId);
        if (optionalDevice.isEmpty() || !optionalDevice.get().getUserId().equals(user.getId())) {
            java.util.Map<String, String> error = new java.util.HashMap<>();
            error.put("error", "Device not found");
            return ResponseEntity.status(404).body(error);
        }

        trustedDeviceRepository.deleteByIdAndUserId(deviceId, user.getId());
        java.util.Map<String, String> response = new java.util.HashMap<>();
        response.put("message", "Device deleted successfully");
        return ResponseEntity.ok(response);
    }
}
