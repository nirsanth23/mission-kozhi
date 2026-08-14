package com.hms.Backend.admin.aspect;

import com.hms.Backend.admin.annotation.Auditable;
import com.hms.Backend.admin.service.AuditLogService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.AfterReturning;
import org.aspectj.lang.annotation.AfterThrowing;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Pointcut;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.lang.reflect.Method;

@Aspect
@Component
@RequiredArgsConstructor
@Slf4j
public class AuditAspect {

    private final AuditLogService auditLogService;

    @Pointcut("@annotation(com.hms.Backend.admin.annotation.Auditable) || " +
              "(" +
              "  within(com.hms.Backend..*) && " +
              "  !within(com.hms.Backend.login.controller.AuthController) && " +
              "  !within(com.hms.Backend.login.controller.UserController) && " +
              "  !within(com.hms.Backend.patient_portal.controller.PatientPortalController) && " +
              "  !within(com.hms.Backend.admin.controller.OtpController) && " +
              "  (within(@org.springframework.web.bind.annotation.RestController *) || " +
              "   within(@org.springframework.stereotype.Controller *)) && " +
              "  (@annotation(org.springframework.web.bind.annotation.PostMapping) || " +
              "   @annotation(org.springframework.web.bind.annotation.PutMapping) || " +
              "   @annotation(org.springframework.web.bind.annotation.DeleteMapping) || " +
              "   @annotation(org.springframework.web.bind.annotation.PatchMapping))" +
              ")")
    public void auditableOperation() {}

    @AfterReturning(pointcut = "auditableOperation()", returning = "result")
    public void logAuditSuccess(JoinPoint joinPoint, Object result) {
        processAuditLog(joinPoint, null, result);
    }

    @AfterThrowing(pointcut = "auditableOperation()", throwing = "ex")
    public void logAuditFailure(JoinPoint joinPoint, Exception ex) {
        processAuditLog(joinPoint, ex, null);
    }

    private void processAuditLog(JoinPoint joinPoint, Exception ex, Object result) {
        try {
            MethodSignature signature = (MethodSignature) joinPoint.getSignature();
            Method method = signature.getMethod();
            Auditable auditable = method.getAnnotation(Auditable.class);

            String action;
            String module;

            if (auditable != null) {
                action = auditable.action();
                module = auditable.module();
            } else {
                action = inferAction(method);
                module = determineModule(joinPoint.getTarget().getClass());
            }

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

            String description;
            String status;

            if (ex != null) {
                status = "FAILURE";
                description = String.format("%s action in %s failed: %s", action, module, ex.getMessage());
                String argsStr = formatArgs(joinPoint.getArgs());
                if (!argsStr.isEmpty()) {
                    description += " | Details: " + argsStr;
                }
            } else {
                status = "SUCCESS";
                description = buildDescription(method, action, module, joinPoint.getArgs(), result);
            }

            if (description != null && description.length() > 2000) {
                description = description.substring(0, 1997) + "...";
            }

            auditLogService.logAction(
                    username,
                    userRole,
                    action,
                    module,
                    description,
                    ipAddress,
                    status
            );

        } catch (Exception e) {
            log.error("Error occurred while processing audit log aspect: ", e);
        }
    }

    private String inferAction(Method method) {
        if (method.isAnnotationPresent(PostMapping.class)) {
            return "CREATE";
        } else if (method.isAnnotationPresent(PutMapping.class) || method.isAnnotationPresent(PatchMapping.class)) {
            return "UPDATE";
        } else if (method.isAnnotationPresent(DeleteMapping.class)) {
            return "DELETE";
        }
        return "WRITE";
    }

    private String determineModule(Class<?> clazz) {
        String className = clazz.getSimpleName();
        String packageName = clazz.getPackageName();

        if (packageName.contains(".doctor")) {
            return "Doctor Portal";
        } else if (packageName.contains(".nurse")) {
            return "Nurse Portal";
        } else if (packageName.contains(".lab")) {
            return "Laboratory";
        } else if (packageName.contains(".pharmacist")) {
            return "Pharmacy";
        } else if (packageName.contains(".receptionist")) {
            return "Receptionist Portal";
        } else if (packageName.contains(".patient_portal")) {
            return "Patient Portal";
        } else if (packageName.contains(".admin")) {
            if (className.contains("Asset")) return "Assets";
            if (className.contains("Blood")) return "Blood Bank";
            if (className.contains("Role") || className.contains("UserRegistration")) return "User Management";
            if (className.contains("Billing")) return "Billing";
            if (className.contains("Inventory") || className.contains("Stock") || className.contains("Disposal")) return "Inventory";
            if (className.contains("Ambulance")) return "Ambulance Management";
            if (className.contains("Ward") || className.contains("Bed")) return "Ward Management";
            return "Admin Portal";
        }
        return "System";
    }

    private String formatArgs(Object[] args) {
        if (args == null || args.length == 0) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        for (Object arg : args) {
            if (arg == null || arg.getClass().getName().startsWith("org.springframework") || 
                arg instanceof jakarta.servlet.ServletRequest || arg instanceof jakarta.servlet.ServletResponse || 
                arg instanceof org.springframework.validation.BindingResult || arg instanceof org.springframework.security.core.Authentication) {
                continue;
            }
            if (sb.length() > 0) {
                sb.append(", ");
            }
            String str = arg.toString();
            if (str.length() > 600) {
                str = str.substring(0, 597) + "...";
            }
            sb.append(str);
        }
        return sb.toString();
    }

    private String formatMethodName(String methodName) {
        if (methodName == null || methodName.isEmpty()) {
            return "Operation";
        }
        String[] words = methodName.split("(?=\\p{Upper})");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < words.length; i++) {
            String word = words[i];
            if (i == 0) {
                sb.append(Character.toUpperCase(word.charAt(0))).append(word.substring(1));
            } else {
                sb.append(" ").append(word.toLowerCase());
            }
        }
        return sb.toString();
    }

    private Long findLongArgument(Object[] args) {
        if (args == null) return null;
        for (Object arg : args) {
            if (arg instanceof Long val) {
                return val;
            }
        }
        return null;
    }

    private String findStringArgument(Object[] args) {
        if (args == null) return null;
        for (Object arg : args) {
            if (arg instanceof String val) {
                if (val.length() < 100 && !val.contains("{") && !val.contains("[")) {
                    return val;
                }
            }
        }
        return null;
    }

    private String buildDescription(Method method, String action, String module, Object[] args, Object result) {
        String friendlyAction = formatMethodName(method.getName());
        StringBuilder desc = new StringBuilder();

        if (args != null && args.length > 0) {
            for (Object arg : args) {
                if (arg == null) continue;

                // ── USER MANAGEMENT & PROFILE ──────────────────────────────────────────
                if (arg instanceof com.hms.Backend.admin.dto.UserRegistrationRequest req) {
                    return String.format("Registered new user account: %s (Role: %s, Name: %s)", req.getEmail(), req.getRole(), req.getName());
                }
                if (arg instanceof com.hms.Backend.admin.dto.UserProfileUpdateRequest req) {
                    return String.format("Updated profile information for user: %s", req.getName());
                }
                if (arg instanceof com.hms.Backend.admin.dto.AdminRoleDto role) {
                    return String.format("Updated configuration permissions for Role: %s", role.getName());
                }

                // ── BLOOD BANK & ASSETS ───────────────────────────────────────────────
                if (arg instanceof com.hms.Backend.admin.model.BloodDonor donor) {
                    return String.format("Registered new blood donor: %s (Blood Group: %s)", donor.getName(), donor.getBloodGroup());
                }
                if (arg instanceof com.hms.Backend.admin.model.BloodRequest req) {
                    return String.format("Requested %d units of blood (Group: %s) for patient: %s", req.getQuantity(), req.getBloodGroup(), req.getPatientName());
                }
                if (arg instanceof com.hms.Backend.admin.model.Asset asset) {
                    return String.format("Registered new asset: %s (Code: %s, Location: %s)", asset.getName(), asset.getAssetId(), asset.getLocation());
                }

                // ── DOCTOR MODULE ──────────────────────────────────────────────────────
                if (arg instanceof com.hms.Backend.doctor.dto.DoctorPrescriptionCreateRequestDto req) {
                    return String.format("Issued new medical prescription for patient: %s (Code: %s)", req.getPatientName(), req.getPatientCode());
                }
                if (arg instanceof com.hms.Backend.doctor.dto.DoctorLabRequestCreateRequestDto req) {
                    return String.format("Placed laboratory test order for patient: %s (Code: %s)", req.getPatientName(), req.getPatientCode());
                }
                if (arg instanceof com.hms.Backend.doctor.dto.DoctorConsultationVisitCreateRequestDto req) {
                    return String.format("Registered consultation visit session for patient: %s (Type: %s)", req.getPatientCode(), req.getVisitType());
                }
                if (arg instanceof com.hms.Backend.doctor.dto.DoctorConsultationSaveRequestDto req) {
                    return String.format("Saved doctor consultation diagnosis: '%s' (Status: %s)", req.getDiagnosis(), req.getStatus());
                }
                if (arg instanceof com.hms.Backend.doctor.model.Observation obs) {
                    return String.format("Recorded patient clinical observation (BP: %s, Temp: %s) for Visit ID: %s", obs.getBloodPressure(), obs.getTemperature() != null ? obs.getTemperature().toString() : "—", obs.getVisitId());
                }
                if (arg instanceof com.hms.Backend.doctor.model.TherapyPlan plan) {
                    return String.format("Created therapy care plan (%s) for Patient: %s (Code: %s)", plan.getTherapyType(), plan.getPatientName(), plan.getPatientCode());
                }
                if (arg instanceof com.hms.Backend.doctor.model.BloodTransfusionRequest req) {
                    return String.format("Requested blood transfusion (Group: %s, Units: %d) for Patient: %s (ID: %s)", req.getBloodGroup(), req.getUnits(), req.getPatientName(), req.getPatientId());
                }

                // ── RECEPTIONIST MODULE ───────────────────────────────────────────────
                if (arg instanceof com.hms.Backend.receptionist.model.PatientRegistration patient) {
                    return String.format("Registered new patient: %s (ID: %s, Nic: %s)", patient.getName(), patient.getPatientId(), patient.getNic());
                }
                if (arg instanceof com.hms.Backend.receptionist.model.PatientAppointment appt) {
                    return String.format("Booked appointment for patient ID: %s with Doctor: %s on %s", appt.getPatientId(), appt.getDoctorName(), appt.getAppointmentDate());
                }
                if (arg instanceof com.hms.Backend.receptionist.model.Inpatient inp) {
                    return String.format("Admitted patient ID: %s to Inpatient Ward: %s (Room: %s)", inp.getPatientId(), inp.getWard(), inp.getRoom());
                }
                if (arg instanceof com.hms.Backend.receptionist.model.Billing bill) {
                    return String.format("Updated billing summary statistics (Total Collected: %.2f)", bill.getTotalCollected());
                }
                if (arg instanceof com.hms.Backend.receptionist.model.ConsultationBilling bill) {
                    return String.format("Processed consultation billing for patient: %s (Amount: %.2f, Status: %s)", bill.getPatientName(), bill.getAmount(), bill.getStatus());
                }
                if (arg instanceof com.hms.Backend.receptionist.model.InpatientBilling bill) {
                    return String.format("Processed inpatient ward fee collection from patient: %s (Amount: %s, Status: %s)", bill.getPatientName(), bill.getTotalAmount().toString(), bill.getStatus());
                }
                if (arg instanceof com.hms.Backend.receptionist.model.InsuranceClaim claim) {
                    return String.format("Submitted medical insurance claim for Patient ID: %s (Company: %s, Total Bill: %s)", claim.getPatientId(), claim.getInsuranceCompany(), claim.getTotalBill().toString());
                }
                if (arg instanceof com.hms.Backend.receptionist.model.VisitorInquiry inquiry) {
                    return String.format("Logged visitor inquiry check-in for visitor: %s (To meet: %s)", inquiry.getVisitorFullName(), inquiry.getPersonOrDepartmentToMeet());
                }
                if (arg instanceof com.hms.Backend.receptionist.model.DoctorSchedule sched) {
                    return String.format("Updated availability schedule for Doctor ID: %s (Date: %s, Status: %s)", sched.getDoctorId(), sched.getAvailabilityDate().toString(), sched.getStatus());
                }
                if (arg instanceof com.hms.Backend.receptionist.model.Emergency emg) {
                    return String.format("Logged emergency patient admission: %s (Complaint: %s)", emg.getPatientName(), emg.getPrimaryComplaint());
                }

                // ── NURSE MODULE ───────────────────────────────────────────────────────
                if (arg instanceof com.hms.Backend.nurse.model.NurseVitals vitals) {
                    return String.format("Recorded patient vitals for Patient: %s (Temp: %s°C, BP: %s, HR: %s, SpO2: %s)", vitals.getPatientId(), vitals.getTemperature(), vitals.getBloodPressure(), vitals.getHeartRate(), vitals.getSpo2());
                }
                if (arg instanceof com.hms.Backend.nurse.model.NurseDailyNote note) {
                    return String.format("Added daily nursing care note for Patient: %s", note.getPatientId());
                }
                if (arg instanceof com.hms.Backend.nurse.model.NurseExtraService svc) {
                    return String.format("Logged additional nurse service: '%s' for Patient: %s", svc.getServiceType(), svc.getPatientId());
                }
                if (arg instanceof com.hms.Backend.nurse.model.NurseFoodRequest food) {
                    return String.format("Submitted food/dietary request for Ward: %s (Meal: %s, Patient Count: %d)", food.getWardOrUnitName(), food.getMealType(), food.getPatientCount());
                }
                if (arg instanceof com.hms.Backend.nurse.model.NurseInpatientVisit visit) {
                    return String.format("Logged nurse ward rounds check-up visit for Patient: %s", visit.getPatientId());
                }
                if (arg instanceof com.hms.Backend.nurse.model.NurseSupplyRequest supply) {
                    return String.format("Submitted clinical supply request for item: %s (Quantity: %d)", supply.getItemName(), supply.getRequestedQuantity());
                }
                if (arg instanceof com.hms.Backend.nurse.model.NurseTask task) {
                    return String.format("Created daily nursing task list item: '%s'", task.getTitle());
                }
                if (arg instanceof com.hms.Backend.nurse.model.NurseTransfer transfer) {
                    return String.format("Requested ward transfer for Patient: %s to Ward: %s", transfer.getPatientId(), transfer.getToWard());
                }
                if (arg instanceof com.hms.Backend.nurse.model.OTBooking ot) {
                    return String.format("Booked Operation Theatre for Patient: %s (Procedure: %s, Date: %s)", ot.getPatientId(), ot.getProcedureName(), ot.getOperationDate());
                }
                if (arg instanceof com.hms.Backend.nurse.model.DischargeChecklist checklist) {
                    return String.format("Updated discharge clearance checklist details for Patient: %s", checklist.getPatientId());
                }

                // ── PHARMACIST MODULE ──────────────────────────────────────────────────
                if (arg instanceof com.hms.Backend.pharmacist.model.Medicine med) {
                    return String.format("Added new inventory medicine: %s (Strength: %s)", med.getName(), med.getStrength());
                }
                if (arg instanceof com.hms.Backend.pharmacist.model.MedicineGroup grp) {
                    return String.format("Created medicine classification group: %s", grp.getGroupName());
                }
                if (arg instanceof com.hms.Backend.pharmacist.model.MedicineStock stock) {
                    return String.format("Updated medicine inventory stock quantity to: %d (Batch: %s)", stock.getQuantity(), stock.getVendorBatchId());
                }
                if (arg instanceof com.hms.Backend.pharmacist.model.Prescription prescription) {
                    return String.format("Dispensed prescription medicines to patient: %s (Prescription ID: %d)", prescription.getPatientName(), prescription.getId());
                }
                if (arg instanceof com.hms.Backend.pharmacist.model.Supplier supplier) {
                    return String.format("Registered new pharmaceutical supplier: %s (Phone: %s)", supplier.getName(), supplier.getPhone());
                }
                if (arg instanceof com.hms.Backend.pharmacist.model.SupplierRequest request) {
                    return String.format("Submitted request to register supplier: %s (Contact: %s)", request.getName(), request.getContactPerson());
                }

                // ── LABORATORY MODULE ──────────────────────────────────────────────────
                if (arg instanceof com.hms.Backend.lab.model.LabInventoryItem item) {
                    return String.format("Added new laboratory inventory item: %s (Category: %s)", item.getItemName(), item.getLabCategory());
                }
                if (arg instanceof com.hms.Backend.lab.model.LabInventoryTransaction txn) {
                    return String.format("Recorded lab inventory stock transaction for: %s (Change: %s)", txn.getItemName(), txn.getQuantityChanged().toString());
                }
                if (arg instanceof com.hms.Backend.lab.model.Sample sample) {
                    return String.format("Collected and registered laboratory test specimen sample (Barcode: %s)", sample.getBarcodeNumber());
                }
                if (arg instanceof com.hms.Backend.lab.model.InternalMessage msg) {
                    return String.format("Sent internal communication message: '%s' from %s to %s", msg.getBody(), msg.getSenderUsername(), msg.getReceiverUsername());
                }
            }
        }

        Long idArg = findLongArgument(args);
        String stringArg = findStringArgument(args);

        if (method.getName().equals("submitResult")) {
            return String.format("Submitted final lab test results for Test Request ID: %s", idArg != null ? idArg : "unknown");
        }
        if (method.getName().equals("saveDraft")) {
            return String.format("Saved lab test result draft for Test Request ID: %s", idArg != null ? idArg : "unknown");
        }
        if (method.getName().equals("takeTest")) {
            return String.format("Assigned lab test request ID %s to technician", idArg != null ? idArg : "unknown");
        }
        if (method.getName().equals("collectSample")) {
            return String.format("Collected specimen sample for lab test request ID %s", idArg != null ? idArg : "unknown");
        }
        if (method.getName().equals("sendToMachine")) {
            return String.format("Sent sample for lab request ID %s to analysis machine", idArg != null ? idArg : "unknown");
        }
        if (method.getName().equals("addVisitNote")) {
            return String.format("Added clinical note to visit ID: %s", idArg != null ? idArg : "unknown");
        }
        if (method.getName().equals("cancelVisit")) {
            return String.format("Cancelled patient visit ID: %s", idArg != null ? idArg : "unknown");
        }
        if (method.getName().equals("saveConsultation")) {
            return String.format("Saved final consultation details for visit ID: %s", idArg != null ? idArg : "unknown");
        }

        desc.append(friendlyAction);
        if (idArg != null) {
            desc.append(" (Request/Resource ID: ").append(idArg).append(")");
        } else if (stringArg != null && !stringArg.isEmpty()) {
            desc.append(" (Target: ").append(stringArg).append(")");
        } else {
            String formattedArgs = formatArgs(args);
            if (!formattedArgs.isEmpty()) {
                desc.append(": ").append(formattedArgs);
            }
        }

        return desc.toString();
    }
}
