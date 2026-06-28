package com.hms.Backend.admin.aspect;

import com.hms.Backend.admin.annotation.Auditable;
import com.hms.Backend.admin.service.AuditLogService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.AfterReturning;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Aspect
@Component
@RequiredArgsConstructor
@Slf4j
public class AuditAspect {

    private final AuditLogService auditLogService;

    @AfterReturning(pointcut = "@annotation(auditable)", returning = "result")
    public void logAudit(JoinPoint joinPoint, Auditable auditable, Object result) {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String username = "anonymous";
            String userRole = "UNKNOWN";

            if (auth != null && auth.isAuthenticated()) {
                username = auth.getName();
                userRole = auth.getAuthorities().stream()
                        .map(a -> a.getAuthority().replace("ROLE_", ""))
                        .findFirst()
                        .orElse("UNKNOWN");
            }

            String ipAddress = "UNKNOWN";
            try {
                ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
                if (attributes != null) {
                    HttpServletRequest request = attributes.getRequest();
                    ipAddress = request.getHeader("X-Forwarded-For");
                    if (ipAddress == null || ipAddress.isEmpty() || "unknown".equalsIgnoreCase(ipAddress)) {
                        ipAddress = request.getRemoteAddr();
                    }
                }
            } catch (Exception e) {
                log.warn("Failed to get HttpServletRequest for audit log IP: {}", e.getMessage());
            }

            String description = buildDescription(auditable.action(), auditable.module(), joinPoint.getArgs(), result);

            auditLogService.logAction(
                    username,
                    userRole,
                    auditable.action(),
                    auditable.module(),
                    description,
                    ipAddress,
                    "SUCCESS"
            );

        } catch (Exception e) {
            log.error("Error occurred while processing audit log aspect: ", e);
        }
    }

    private String buildDescription(String action, String module, Object[] args, Object result) {
        StringBuilder desc = new StringBuilder();
        desc.append(action).append(" action in ").append(module);

        if (args != null && args.length > 0) {
            for (Object arg : args) {
                if (arg instanceof com.hms.Backend.admin.dto.UserRegistrationRequest req) {
                    desc.append(": Registered new user: ").append(req.getEmail())
                        .append(" with role: ").append(req.getRole())
                        .append(" (").append(req.getName()).append(")");
                    return desc.toString();
                } else if (arg instanceof com.hms.Backend.admin.dto.UserProfileUpdateRequest req) {
                    desc.append(": Updated user profile details (").append(req.getName()).append(")");
                    return desc.toString();
                } else if (arg instanceof com.hms.Backend.admin.dto.AdminRoleDto role) {
                    desc.append(": Role: ").append(role.getName())
                        .append(" with permissions: ").append(role.getPermissions());
                    return desc.toString();
                } else if (arg instanceof com.hms.Backend.admin.model.BloodDonor donor) {
                    desc.append(": Blood donor: ").append(donor.getName())
                        .append(" (Blood Group: ").append(donor.getBloodGroup()).append(")");
                    return desc.toString();
                } else if (arg instanceof com.hms.Backend.admin.model.BloodRequest req) {
                    desc.append(": Blood request for: ").append(req.getPatientName())
                        .append(" (Group: ").append(req.getBloodGroup())
                        .append(", Units: ").append(req.getQuantity()).append(")");
                    return desc.toString();
                } else if (arg instanceof com.hms.Backend.admin.model.Asset asset) {
                    desc.append(": Asset: ").append(asset.getName())
                        .append(" (Code: ").append(asset.getAssetId())
                        .append(", Location: ").append(asset.getLocation()).append(")");
                    return desc.toString();
                } else if (arg instanceof Long id && "DELETE".equalsIgnoreCase(action)) {
                    desc.append(": Deleted resource ID: ").append(id);
                    return desc.toString();
                }
            }
        }

        if (result != null) {
            String resStr = result.toString();
            if (resStr.length() < 100) {
                desc.append(" returned: ").append(resStr);
            }
        }

        return desc.toString();
    }
}
