package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.model.DoctorConsultationFee;
import com.hms.Backend.admin.model.DoctorDutyConsultation;
import com.hms.Backend.admin.repository.DoctorConsultationFeeRepository;
import com.hms.Backend.admin.repository.DoctorDutyConsultationRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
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

    @Autowired
    private DoctorConsultationFeeRepository docConsultationFeeRepository;

    @Autowired
    private DoctorDutyConsultationRepository docDutyConsultationRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private AdminServiceOtherPricingRepository otherPricingRepository;

    @Autowired(required = false)
    private com.hms.Backend.receptionist.repository.OpdAppointmentRepository opdAppointmentRepository;

    public String getNextAppointmentId() {
        int maxApptNum = 0;
        Optional<PatientAppointment> lastAppt = appointmentRepository.findLastAppointmentByNumericId();
        if (lastAppt.isPresent() && lastAppt.get().getAppointmentId() != null) {
            String lastId = lastAppt.get().getAppointmentId();
            if (lastId.startsWith("API")) {
                try {
                    maxApptNum = Math.max(maxApptNum, Integer.parseInt(lastId.substring(3)));
                } catch (NumberFormatException ignored) {}
            }
        }

        if (opdAppointmentRepository != null) {
            try {
                Optional<com.hms.Backend.receptionist.model.OpdAppointment> lastOpd = opdAppointmentRepository.findLastAppointmentByNumericId();
                if (lastOpd.isPresent() && lastOpd.get().getAppointmentId() != null) {
                    String lastId = lastOpd.get().getAppointmentId();
                    if (lastId.startsWith("API")) {
                        try {
                            maxApptNum = Math.max(maxApptNum, Integer.parseInt(lastId.substring(3)));
                        } catch (NumberFormatException ignored) {}
                    }
                }
            } catch (Exception ignored) {}
        }

        return "API" + (maxApptNum + 1);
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

    public boolean isDuplicateAppointment(String patientId, String patientName, String doctorName, String date, String excludeApptId) {
        if (doctorName == null || date == null || ((patientId == null || patientId.isBlank()) && (patientName == null || patientName.isBlank()))) {
            return false;
        }
        String cleanDoc = cleanDoctorName(doctorName);
        List<PatientAppointment> existing = appointmentRepository.findByAppointmentDate(date);
        for (PatientAppointment pa : existing) {
            if (excludeApptId != null && excludeApptId.equals(pa.getAppointmentId())) continue;
            if (pa.getStatus() != null) {
                String st = pa.getStatus().trim();
                if (st.equalsIgnoreCase("Cancelled") || st.equalsIgnoreCase("Canceled") || st.equalsIgnoreCase("Rescheduled")) {
                    continue;
                }
            }
            
            String paDoc = cleanDoctorName(pa.getDoctorName());
            if (!paDoc.equalsIgnoreCase(cleanDoc)) continue;
            
            boolean matchPatient = false;
            if (patientId != null && !patientId.isBlank() && pa.getPatientId() != null && pa.getPatientId().equalsIgnoreCase(patientId.trim())) {
                matchPatient = true;
            } else if (patientName != null && !patientName.isBlank() && pa.getPatientName() != null && pa.getPatientName().trim().equalsIgnoreCase(patientName.trim())) {
                matchPatient = true;
            }
            if (matchPatient) {
                return true;
            }
        }
        return false;
    }

    public PatientAppointment saveAppointment(PatientAppointment appointment) {
        if (appointment.getAppointmentId() == null || appointment.getAppointmentId().isBlank()) {
            appointment.setAppointmentId(getNextAppointmentId());
        }
        if (appointment.getDoctorName() != null && appointment.getAppointmentDate() != null && appointment.getAppointmentTime() != null) {
            if (isDuplicateAppointment(appointment.getPatientId(), appointment.getPatientName(), appointment.getDoctorName(), appointment.getAppointmentDate(), appointment.getAppointmentId())) {
                throw new RuntimeException("Patient already has an active appointment with Dr. " + cleanDoctorName(appointment.getDoctorName()) + " on " + appointment.getAppointmentDate() + "!");
            }
            int remaining = getRemainingSlots(appointment.getDoctorName(), appointment.getAppointmentDate(), appointment.getAppointmentTime());
            if (remaining <= 0) {
                throw new RuntimeException("No slots available for this time!");
            }
            String cleanDoc = cleanDoctorName(appointment.getDoctorName());
            String normTime = normalizeTime(appointment.getAppointmentTime());
            Integer repoMax = appointmentRepository.findMaxQueueNumber(appointment.getDoctorName(), appointment.getAppointmentDate(), appointment.getAppointmentTime());
            int maxQueue = (repoMax != null && repoMax > 0) ? repoMax : 0;
            if (maxQueue == 0) {
                List<PatientAppointment> existing = appointmentRepository.findByAppointmentDate(appointment.getAppointmentDate());
                if (existing != null) {
                    for (PatientAppointment pa : existing) {
                        if (pa.getAppointmentId() != null && pa.getAppointmentId().equals(appointment.getAppointmentId())) continue;
                        if ("Cancelled".equalsIgnoreCase(pa.getStatus()) || "Rescheduled".equalsIgnoreCase(pa.getStatus())) continue;
                        
                        String paDoc = cleanDoctorName(pa.getDoctorName());
                        String paTime = normalizeTime(pa.getAppointmentTime());
                        if (paDoc.equalsIgnoreCase(cleanDoc) && paTime.equals(normTime)) {
                            if (pa.getQueueNumber() != null && pa.getQueueNumber() > maxQueue) {
                                maxQueue = pa.getQueueNumber();
                            }
                        }
                    }
                }
            }
            appointment.setQueueNumber(maxQueue + 1);
        }
        
        return appointmentRepository.save(appointment);
    }

    @org.springframework.transaction.annotation.Transactional
    public void syncPastAppointments() {
        String todayStr = java.time.LocalDate.now().toString();
        List<PatientAppointment> all = appointmentRepository.findAll();
        for (PatientAppointment a : all) {
            if ("Scheduled".equalsIgnoreCase(a.getStatus())) {
                String d = a.getAppointmentDate();
                if (d != null && !d.trim().isEmpty() && d.trim().compareTo(todayStr) < 0) {
                    a.setStatus("Cancelled");
                    appointmentRepository.save(a);
                }
            }
        }
    }

    private boolean isDoctorDutyActiveOnDate(String doctorName, String appointmentDate, List<DoctorDutyConsultation> allDuties) {
        if (doctorName == null || appointmentDate == null || allDuties == null || allDuties.isEmpty()) {
            return true;
        }
        try {
            java.time.LocalDate date = java.time.LocalDate.parse(appointmentDate);
            String apptDay = date.getDayOfWeek().name();
            String cleanDoc = doctorName.replaceAll("(?i)^Dr\\.\\s*", "").trim();

            for (DoctorDutyConsultation duty : allDuties) {
                if (duty.getDayOfWeek() == null || !duty.getDayOfWeek().equalsIgnoreCase(apptDay)) continue;
                String dutyDoc = (duty.getDoctorName() != null ? duty.getDoctorName() : "").replaceAll("(?i)^Dr\\.\\s*", "").trim();
                if (dutyDoc.equalsIgnoreCase(cleanDoc)) {
                    if (Boolean.TRUE.equals(duty.getIsOff())) {
                        return false;
                    }
                    if (duty.getStartTime() == null || duty.getStartTime().isBlank()) {
                        return false;
                    }
                    return true;
                }
            }
        } catch (Exception ignored) {}
        return true;
    }

    public Optional<PatientAppointment> getAppointmentById(String id) {
        syncPastAppointments();
        return appointmentRepository.findById(id);
    }

    public List<PatientAppointment> getAllAppointments() {
        syncPastAppointments();
        List<PatientAppointment> all = appointmentRepository.findAll();
        List<DoctorDutyConsultation> duties = docDutyConsultationRepository != null ? docDutyConsultationRepository.findAll() : List.of();
        return all.stream()
                .filter(a -> isDoctorDutyActiveOnDate(a.getDoctorName(), a.getAppointmentDate(), duties))
                .collect(java.util.stream.Collectors.toList());
    }

    public List<PatientAppointment> getAppointmentsByDoctorName(String doctorName) {
        syncPastAppointments();
        List<PatientAppointment> list = appointmentRepository.findByDoctorName(doctorName);
        List<DoctorDutyConsultation> duties = docDutyConsultationRepository != null ? docDutyConsultationRepository.findAll() : List.of();
        return list.stream()
                .filter(a -> isDoctorDutyActiveOnDate(a.getDoctorName(), a.getAppointmentDate(), duties))
                .collect(java.util.stream.Collectors.toList());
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
            if (appointment.getCheckinTime() == null || appointment.getCheckinTime().isBlank()) {
                appointment.setCheckinTime(java.time.LocalTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm")));
            }
            appointment.setUpdatedAt(java.time.LocalDateTime.now());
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
                    Optional<DoctorConsultationFee> feeOpt = docConsultationFeeRepository.findByDoctorNameIgnoreCase(cleanName);
                    if (feeOpt.isEmpty()) {
                        feeOpt = docConsultationFeeRepository.findByDoctorNameIgnoreCase(savedAppt.getDoctorName());
                    }
                    if (feeOpt.isPresent()) {
                        if ("Follow-up".equalsIgnoreCase(savedAppt.getConsultationType())) {
                            doctorFee = feeOpt.get().getFollowupFee() != null ? feeOpt.get().getFollowupFee().doubleValue() : 1600.0;
                        } else {
                            doctorFee = feeOpt.get().getConsultationFee() != null ? feeOpt.get().getConsultationFee().doubleValue() : 1500.0;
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

    @org.springframework.transaction.annotation.Transactional
    public PatientAppointment undoCheckInPatient(String id) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setStatus("Scheduled");
            appointment.setCheckinTime(null);
            appointment.setUpdatedAt(java.time.LocalDateTime.now());
            PatientAppointment savedAppt = appointmentRepository.save(appointment);
            
            try {
                Optional<ConsultationBilling> billingOpt = billingRepository.findByAppointmentId(savedAppt.getAppointmentId());
                if (billingOpt.isPresent()) {
                    ConsultationBilling billing = billingOpt.get();
                    billing.setStatus("Pending");
                    billingRepository.save(billing);
                }
            } catch (Exception ignored) {}
            
            return savedAppt;
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }
    
    public java.util.Map<String, Double> getFeesForAppointment(String id) {
        return appointmentRepository.findById(id).map(savedAppt -> {
            Double doctorFee = 1500.0;
            String cleanName = cleanDoctorName(savedAppt.getDoctorName());
            Optional<DoctorConsultationFee> feeOpt = docConsultationFeeRepository.findByDoctorNameIgnoreCase(cleanName);
            if (feeOpt.isEmpty()) {
                feeOpt = docConsultationFeeRepository.findByDoctorNameIgnoreCase(savedAppt.getDoctorName());
            }
            if (feeOpt.isPresent()) {
                if ("Follow-up".equalsIgnoreCase(savedAppt.getConsultationType())) {
                    doctorFee = feeOpt.get().getFollowupFee() != null ? feeOpt.get().getFollowupFee().doubleValue() : 1600.0;
                } else {
                    doctorFee = feeOpt.get().getConsultationFee() != null ? feeOpt.get().getConsultationFee().doubleValue() : 1500.0;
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
            if ("Checked In".equalsIgnoreCase(status) && (appointment.getCheckinTime() == null || appointment.getCheckinTime().isBlank())) {
                appointment.setCheckinTime(java.time.LocalTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm")));
            }
            if ("Cancelled".equalsIgnoreCase(status) || "Canceled".equalsIgnoreCase(status)) {
                appointment.setQueueNumber(null);
                try {
                    Optional<ConsultationBilling> existingBilling = billingRepository.findByAppointmentId(appointment.getAppointmentId());
                    if (existingBilling.isPresent()) {
                        ConsultationBilling billing = existingBilling.get();
                        if (!"Paid".equalsIgnoreCase(billing.getStatus()) && !"Completed".equalsIgnoreCase(billing.getStatus())) {
                            billing.setStatus("Cancelled");
                            billingRepository.save(billing);
                        }
                    }
                } catch (Exception ignored) {}
            }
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
                        Optional<DoctorConsultationFee> feeOpt = docConsultationFeeRepository.findByDoctorNameIgnoreCase(cleanName);
                        if (feeOpt.isEmpty()) {
                            feeOpt = docConsultationFeeRepository.findByDoctorNameIgnoreCase(savedAppt.getDoctorName());
                        }
                        if (feeOpt.isPresent()) {
                            if ("Follow-up".equalsIgnoreCase(savedAppt.getConsultationType())) {
                                doctorFee = feeOpt.get().getFollowupFee() != null ? feeOpt.get().getFollowupFee().doubleValue() : 1600.0;
                            } else {
                                doctorFee = feeOpt.get().getConsultationFee() != null ? feeOpt.get().getConsultationFee().doubleValue() : 1500.0;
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
                Optional<DoctorDutyConsultation> dutyOpt = docDutyConsultationRepository
                        .findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndDayOfWeekIgnoreCase(doc.getName(), doc.getSpecialization(), dayOfWeekStr);

                if (dutyOpt.isPresent()) {
                    DoctorDutyConsultation duty = dutyOpt.get();
                    if (Boolean.TRUE.equals(duty.getIsOff())) {
                        return 0;
                    }
                    int maxSlots = duty.getMaxSlots() != null ? duty.getMaxSlots() : 20;
                    List<PatientAppointment> apps = appointmentRepository.findByDoctorNameInAndAppointmentDate(
                            java.util.List.of(cleanName, doctorName, doc.getName()), date);
                    long current = apps.stream()
                            .filter(a -> a.getAppointmentTime() != null && !"Cancelled".equalsIgnoreCase(a.getStatus()))
                            .count();
                    return Math.max(0, maxSlots - (int) current);
                }
            }
        } catch (Exception e) {
            // Fallback
        }

        String cleanName = cleanDoctorName(doctorName);
        List<PatientAppointment> apps = appointmentRepository.findByDoctorNameInAndAppointmentDate(
                java.util.List.of(cleanName, doctorName), date);
        long current = apps.stream()
                .filter(a -> a.getAppointmentTime() != null && !"Cancelled".equalsIgnoreCase(a.getStatus()))
                .count();
        return (int) Math.max(0, 20 - current);
    }
}
