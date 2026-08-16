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
