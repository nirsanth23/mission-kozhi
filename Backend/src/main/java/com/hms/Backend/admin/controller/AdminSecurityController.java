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
        java.util.List<com.hms.Backend.login.model.User> lockedUsers = userRepository.findByLockedUntilAfter(java.time.LocalDateTime.now());
        java.util.List<java.util.Map<String, Object>> result = new java.util.ArrayList<>();
        for (com.hms.Backend.login.model.User user : lockedUsers) {
            java.util.Map<String, Object> map = new java.util.HashMap<>();
            map.put("id", user.getId());
            map.put("username", user.getUsername());
            map.put("role", user.getRole());
            map.put("failedLoginAttempts", user.getFailedLoginAttempts());
            map.put("lockedUntil", user.getLockedUntil());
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
