package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.hms.Backend.admin.model.AdminDoctorFeeConfig;
import com.hms.Backend.admin.model.AdminDoctorDutyDay;
import com.hms.Backend.admin.model.AdminDoctorDutySlot;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.AdminDoctorFeeConfigRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.admin.repository.AdminDoctorSlotOverrideRepository;
import com.hms.Backend.admin.model.AdminServiceOtherPricing;
import com.hms.Backend.admin.repository.AdminServiceOtherPricingRepository;
import com.hms.Backend.receptionist.model.ConsultationBilling;
import com.hms.Backend.receptionist.repository.ConsultationBillingRepository;

import java.util.List;
import java.util.Optional;

@Service
public class PatientAppointmentService {

    @Autowired
    private PatientAppointmentRepository appointmentRepository;

    @Autowired
    private ConsultationBillingRepository billingRepository;

    public String getNextAppointmentId() {
        Optional<PatientAppointment> lastAppt = appointmentRepository.findLastAppointmentByNumericId();
        if (lastAppt.isPresent() && lastAppt.get().getAppointmentId() != null) {
            String lastId = lastAppt.get().getAppointmentId();
            if (lastId.startsWith("API")) {
                try {
                    int num = Integer.parseInt(lastId.substring(3));
                    return "API" + (num + 1);
                } catch (NumberFormatException e) {
                    return "API1";
                }
            }
        }
        return "API1";
    }

    public String generateNextInvoiceId() {
        Optional<ConsultationBilling> lastBilling = billingRepository.findFirstByOrderByIdDesc();
        if (lastBilling.isPresent() && lastBilling.get().getInvoiceId() != null) {
            String lastId = lastBilling.get().getInvoiceId();
            if (lastId.startsWith("INV")) {
                try {
                    int num = Integer.parseInt(lastId.substring(3));
                    return "INV" + (num + 1);
                } catch (NumberFormatException e) {
                    return "INV1";
                }
            }
        }
        return "INV1";
    }


    public PatientAppointment saveAppointment(PatientAppointment appointment) {
        if (appointment.getAppointmentId() == null || appointment.getAppointmentId().isBlank()) {
            appointment.setAppointmentId(getNextAppointmentId());
        }
        if (appointment.getDoctorName() != null && appointment.getAppointmentDate() != null && appointment.getAppointmentTime() != null) {
            int remaining = getRemainingSlots(appointment.getDoctorName(), appointment.getAppointmentDate(), appointment.getAppointmentTime());
            if (remaining <= 0) {
                throw new RuntimeException("No slots available for this time!");
            }
            Integer maxQueue = appointmentRepository.findMaxQueueNumber(appointment.getDoctorName(), appointment.getAppointmentDate(), appointment.getAppointmentTime());
            appointment.setQueueNumber(maxQueue + 1);
        }
        
        return appointmentRepository.save(appointment);
    }

    public Optional<PatientAppointment> getAppointmentById(String id) {
        return appointmentRepository.findById(id);
    }

    public List<PatientAppointment> getAllAppointments() {
        return appointmentRepository.findAll();
    }

    public List<PatientAppointment> getAppointmentsByDoctorName(String doctorName) {
        return appointmentRepository.findByDoctorName(doctorName);
    }

    public PatientAppointment updateArrivedStatus(String id, Boolean arrived) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setStatus("Checked In");
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }

    @org.springframework.transaction.annotation.Transactional
    public PatientAppointment checkInPatient(String id, String method) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setStatus("Checked In");
            PatientAppointment savedAppt = appointmentRepository.save(appointment);
            
            try {
                Optional<ConsultationBilling> billingOpt = billingRepository.findByAppointmentId(savedAppt.getAppointmentId());
                if (billingOpt.isPresent()) {
                    ConsultationBilling billing = billingOpt.get();
                    billing.setStatus("Paid");
                    if (method != null && !method.isBlank()) {
                        billing.setMethod(method);
                    } else if ("-".equals(billing.getMethod())) {
                        billing.setMethod("Cash");
                    }
                    billingRepository.save(billing);
                } else {
                    // Straight to checkin from Scheduled
                    ConsultationBilling billing = new ConsultationBilling();
                    billing.setPatientName(savedAppt.getPatientName() != null ? savedAppt.getPatientName() : "Unknown");
                    billing.setDoctorName(savedAppt.getDoctorName() != null ? savedAppt.getDoctorName() : "Unknown");
                    billing.setAppointmentId(savedAppt.getAppointmentId());
                    billing.setDate(java.time.LocalDate.now());
                    billing.setInvoiceId(generateNextInvoiceId());
                    
                    if (method != null && !method.isBlank()) {
                        billing.setMethod(method);
                        billing.setStatus("Paid");
                    } else {
                        billing.setMethod("-");
                        billing.setStatus("Pending");
                    }
                    
                    Double doctorFee = 1500.0;
                    String cleanName = cleanDoctorName(savedAppt.getDoctorName());
                    Optional<AdminDoctorFeeConfig> configOpt = configRepository.findFirstByDoctorNameIgnoreCase(cleanName);
                    if (configOpt.isEmpty()) {
                        configOpt = configRepository.findFirstByDoctorNameIgnoreCase(savedAppt.getDoctorName());
                    }
                    if (configOpt.isPresent()) {
                        if ("Follow-up".equalsIgnoreCase(savedAppt.getConsultationType())) {
                            doctorFee = configOpt.get().getFollowUpFee() != null ? configOpt.get().getFollowUpFee().doubleValue() : 1500.0;
                        } else {
                            doctorFee = configOpt.get().getConsultationFee() != null ? configOpt.get().getConsultationFee().doubleValue() : 1500.0;
                        }
                    }
                    
                    Double hospitalFee = 0.0;
                    for (AdminServiceOtherPricing p : otherPricingRepository.findAll()) {
                        if ("Hospital Fee".equalsIgnoreCase(p.getItemName())) {
                            hospitalFee = p.getCharge() != null ? p.getCharge().doubleValue() : 0.0;
                            break;
                        }
                    }
                    
                    billing.setAmount(doctorFee + hospitalFee);
                    billingRepository.save(billing);
                }
            } catch (Exception e) {
                e.printStackTrace();
            }
            
            return savedAppt;
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }
    
    public java.util.Map<String, Double> getFeesForAppointment(String id) {
        return appointmentRepository.findById(id).map(savedAppt -> {
            Double doctorFee = 1500.0;
            String cleanName = cleanDoctorName(savedAppt.getDoctorName());
            Optional<AdminDoctorFeeConfig> configOpt = configRepository.findFirstByDoctorNameIgnoreCase(cleanName);
            if (configOpt.isEmpty()) {
                configOpt = configRepository.findFirstByDoctorNameIgnoreCase(savedAppt.getDoctorName());
            }
            if (configOpt.isPresent()) {
                if ("Follow-up".equalsIgnoreCase(savedAppt.getConsultationType())) {
                    doctorFee = configOpt.get().getFollowUpFee() != null ? configOpt.get().getFollowUpFee().doubleValue() : 1500.0;
                } else {
                    doctorFee = configOpt.get().getConsultationFee() != null ? configOpt.get().getConsultationFee().doubleValue() : 1500.0;
                }
            }
            Double hospitalFee = 0.0;
            for (AdminServiceOtherPricing p : otherPricingRepository.findAll()) {
                if ("Hospital Fee".equalsIgnoreCase(p.getItemName())) {
                    hospitalFee = p.getCharge() != null ? p.getCharge().doubleValue() : 0.0;
                    break;
                }
            }
            java.util.Map<String, Double> fees = new java.util.HashMap<>();
            fees.put("doctorFee", doctorFee);
            fees.put("hospitalFee", hospitalFee);
            fees.put("total", doctorFee + hospitalFee);
            return fees;
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }
    
    @org.springframework.transaction.annotation.Transactional
    public PatientAppointment updateStatus(String id, String status) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setStatus(status);
            PatientAppointment savedAppt = appointmentRepository.save(appointment);
            
            if ("Confirmed".equals(status)) {
                try {
                    Optional<ConsultationBilling> existingBilling = billingRepository.findByAppointmentId(savedAppt.getAppointmentId());
                    if (existingBilling.isEmpty()) {
                        ConsultationBilling billing = new ConsultationBilling();
                        billing.setPatientName(savedAppt.getPatientName() != null ? savedAppt.getPatientName() : "Unknown");
                        billing.setDoctorName(savedAppt.getDoctorName() != null ? savedAppt.getDoctorName() : "Unknown");
                        billing.setAppointmentId(savedAppt.getAppointmentId());
                        billing.setDate(java.time.LocalDate.now());
                        billing.setInvoiceId(generateNextInvoiceId());
                        billing.setMethod("-");
                        billing.setStatus("Pending");
                        
                        Double doctorFee = 1500.0;
                        String cleanName = cleanDoctorName(savedAppt.getDoctorName());
                        Optional<AdminDoctorFeeConfig> configOpt = configRepository.findFirstByDoctorNameIgnoreCase(cleanName);
                        if (configOpt.isEmpty()) {
                            configOpt = configRepository.findFirstByDoctorNameIgnoreCase(savedAppt.getDoctorName());
                        }
                        if (configOpt.isPresent()) {
                            if ("Follow-up".equalsIgnoreCase(savedAppt.getConsultationType())) {
                                doctorFee = configOpt.get().getFollowUpFee() != null ? configOpt.get().getFollowUpFee().doubleValue() : 1500.0;
                            } else {
                                doctorFee = configOpt.get().getConsultationFee() != null ? configOpt.get().getConsultationFee().doubleValue() : 1500.0;
                            }
                        }
                        
                        Double hospitalFee = 0.0;
                        for (AdminServiceOtherPricing p : otherPricingRepository.findAll()) {
                            if ("Hospital Fee".equalsIgnoreCase(p.getItemName())) {
                                hospitalFee = p.getCharge() != null ? p.getCharge().doubleValue() : 0.0;
                                break;
                            }
                        }
                        
                        billing.setAmount(doctorFee + hospitalFee);
                        billingRepository.save(billing);
                    }
                } catch (Exception e) {
                    e.printStackTrace();
                }
            } else if ("Scheduled".equalsIgnoreCase(status) || "Cancelled".equalsIgnoreCase(status)) {
                try {
                    Optional<ConsultationBilling> existingBilling = billingRepository.findByAppointmentId(savedAppt.getAppointmentId());
                    if (existingBilling.isPresent() && "Pending".equalsIgnoreCase(existingBilling.get().getStatus())) {
                        billingRepository.delete(existingBilling.get());
                    }
                } catch (Exception e) {
                    e.printStackTrace();
                }
            }
            return savedAppt;
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }

    public PatientAppointment updateDiagnosis(String id, String diagnosis) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setNotes(diagnosis);
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }

    @org.springframework.transaction.annotation.Transactional
    public void deleteAppointment(String id) {
        appointmentRepository.deleteById(id);
        billingRepository.deleteByAppointmentId(id);
    }

    @Autowired
    private AdminDoctorFeeConfigRepository configRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private AdminDoctorSlotOverrideRepository overrideRepository;
    
    @Autowired
    private AdminServiceOtherPricingRepository otherPricingRepository;

    private static final java.util.regex.Pattern TIME_PATTERN = java.util.regex.Pattern.compile("^(\\d{1,2}):(\\d{2})\\s*(AM|PM)?$", java.util.regex.Pattern.CASE_INSENSITIVE);

    private String normalizeTime(String time) {
        if (time == null) return "";
        time = time.trim().replace(".", ":");
        java.util.regex.Matcher m = TIME_PATTERN.matcher(time);
        if (!m.matches()) {
            return time;
        }
        int hours = Integer.parseInt(m.group(1));
        int minutes = Integer.parseInt(m.group(2));
        String ampm = m.group(3);
        if (ampm != null) {
            ampm = ampm.toUpperCase();
            if (ampm.equals("PM") && hours < 12) hours += 12;
            if (ampm.equals("AM") && hours == 12) hours = 0;
        }
        return String.format("%02d:%02d", hours, minutes);
    }

    private String cleanDoctorName(String doctorName) {
        if (doctorName == null) return "";
        String clean = doctorName.trim();
        if (clean.toLowerCase().startsWith("dr.")) {
            clean = clean.substring(3).trim();
        }
        return clean;
    }

    public Integer getNextAppointmentNo(String doctorName, String date, String time) {
        String cleanName = cleanDoctorName(doctorName);
        List<PatientAppointment> apps = appointmentRepository.findByDoctorNameInAndAppointmentDate(
                java.util.List.of(cleanName, doctorName), date);
        String normalizedSearchTime = normalizeTime(time);
        long count = apps.stream()
                .filter(a -> a.getAppointmentTime() != null && normalizeTime(a.getAppointmentTime()).equals(normalizedSearchTime))
                .count();
        return (int) (count + 1);
    }

    public Integer getRemainingSlots(String doctorName, String date, String time) {
        try {
            java.time.LocalDate targetDate = java.time.LocalDate.parse(date);
            String dayOfWeekStr = targetDate.getDayOfWeek().getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.ENGLISH);

            String cleanName = cleanDoctorName(doctorName);
            Optional<Doctor> docOpt = doctorRepository.findByNameIgnoreCase(cleanName);
            if (!docOpt.isPresent()) {
                docOpt = doctorRepository.findByNameIgnoreCase(doctorName);
            }

            if (docOpt.isPresent()) {
                Doctor doc = docOpt.get();
                Optional<AdminDoctorFeeConfig> configOpt = configRepository
                        .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(doc.getName(), doc.getSpecialization());

                if (!configOpt.isPresent()) {
                    configOpt = configRepository
                            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(cleanDoctorName(doc.getName()), doc.getSpecialization());
                }

                if (configOpt.isPresent()) {
                    AdminDoctorFeeConfig config = configOpt.get();
                    Optional<AdminDoctorDutyDay> dutyDayOpt = config.getDutyDays().stream()
                            .filter(d -> d.getDayOfWeek().equalsIgnoreCase(dayOfWeekStr))
                            .findFirst();

                    if (dutyDayOpt.isPresent()) {
                        AdminDoctorDutyDay dutyDay = dutyDayOpt.get();
                        if (!dutyDay.isOffDuty() && dutyDay.isActive()) {
                            String normalizedSearchTime = normalizeTime(time);
                            for (AdminDoctorDutySlot slot : dutyDay.getSlots()) {
                                if (slot.getActive() && normalizeTime(slot.getStartTime()).equals(normalizedSearchTime)) {
                                    boolean isSlotOverriddenOff = overrideRepository
                                            .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndOverrideDate(doc.getName(), doc.getSpecialization(), targetDate)
                                            .stream()
                                            .anyMatch(o -> o.getStartTime().equals(slot.getStartTime()) && o.getEndTime().equals(slot.getEndTime()) && o.getIsOff());

                                    if (isSlotOverriddenOff) {
                                        return 0;
                                    }

                                    List<PatientAppointment> apps = appointmentRepository.findByDoctorNameInAndAppointmentDate(
                                            java.util.List.of(cleanName, doctorName, doc.getName()), date);
                                    long current = apps.stream()
                                            .filter(a -> a.getAppointmentTime() != null && normalizeTime(a.getAppointmentTime()).equals(normalizedSearchTime) && !"Cancelled".equalsIgnoreCase(a.getStatus()))
                                            .count();

                                    return Math.max(0, slot.getMaxSlots() - (int) current);
                                }
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            // Log and fallback
        }

        // Fallback to default 10 slots if no config is found
        String cleanName = cleanDoctorName(doctorName);
        List<PatientAppointment> apps = appointmentRepository.findByDoctorNameInAndAppointmentDate(
                java.util.List.of(cleanName, doctorName), date);
        String normalizedSearchTime = normalizeTime(time);
        long current = apps.stream()
                .filter(a -> a.getAppointmentTime() != null && normalizeTime(a.getAppointmentTime()).equals(normalizedSearchTime) && !"Cancelled".equalsIgnoreCase(a.getStatus()))
                .count();
        return (int) Math.max(0, 10 - current);
    }
}
