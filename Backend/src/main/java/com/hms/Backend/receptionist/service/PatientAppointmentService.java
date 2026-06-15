package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class PatientAppointmentService {
    // This service handles all appointment logic, like booking, checking slots, and re-ordering tokens.

    @Autowired
    private PatientAppointmentRepository appointmentRepository;

    @Autowired
    private com.hms.Backend.admin.repository.AdminDoctorFeeConfigRepository configRepository;

    @Autowired
    private com.hms.Backend.admin.repository.DoctorRepository doctorRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.GeneralFeeRepository generalFeeRepository;

    // Save or update an appointment. It also checks if the doctor has free slots.
    public PatientAppointment saveAppointment(PatientAppointment appointment) {
        boolean isUpdate = appointment.getId() != null;
        String oldDate = null;
        if (isUpdate) {
            Optional<PatientAppointment> existingOpt = appointmentRepository.findById(appointment.getId());
            if (existingOpt.isPresent()) {
                oldDate = existingOpt.get().getAppointmentDate();
            }
        }

        if (appointment.getDoctor() != null && appointment.getAppointmentDate() != null && appointment.getAppointmentTime() != null) {
            int remaining = getRemainingSlots(appointment.getDoctor().getId(), appointment.getDoctor().getName(), appointment.getAppointmentDate(), appointment.getAppointmentTime());
            if (remaining <= 0) {
                throw new RuntimeException("No slots available for this time!");
            }
        }
        
        PatientAppointment saved = appointmentRepository.save(appointment);

        // Sync GeneralFee upon edit
        if (isUpdate && oldDate != null && appointment.getPatient() != null) {
            String patientId = appointment.getPatient().getPatientId();
            if (patientId != null) {
                List<com.hms.Backend.receptionist.model.GeneralFee> feesToUpdate = generalFeeRepository.findByPatientIdAndDate(patientId, oldDate);
                if (feesToUpdate != null && !feesToUpdate.isEmpty()) {
                    for (com.hms.Backend.receptionist.model.GeneralFee fee : feesToUpdate) {
                        if (appointment.getPatient() != null && appointment.getPatient().getName() != null) {
                            fee.setPatientName(appointment.getPatient().getName());
                        }
                        if (appointment.getDoctor() != null) {
                            fee.setDoctorName(appointment.getDoctor().getName());
                            fee.setDepartment(appointment.getDoctor().getSpecialization());
                        }
                        fee.setDate(appointment.getAppointmentDate());
                    }
                    generalFeeRepository.saveAll(feesToUpdate);
                }
            }
        }

        return saved;
    }

    public Optional<PatientAppointment> getAppointmentById(Long id) {
        return appointmentRepository.findById(id);
    }

    public List<PatientAppointment> getAllAppointments() {
        return appointmentRepository.findAll();
    }

    public List<PatientAppointment> getAppointmentsByDoctor(Long doctorId) {
        return appointmentRepository.findByDoctor_Id(doctorId);
    }

    // Update if the patient has arrived at the hospital. Usually changes booking to "Walk-in".
    public PatientAppointment updateArrivedStatus(Long id, Boolean arrived) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setArrived(arrived);
            if (Boolean.TRUE.equals(arrived)) {
                appointment.setBookingType("Walk-in");
            }
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }

    // Full check-in: mark arrived and set status to "Checked In"
    public PatientAppointment checkInPatient(Long id) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setArrived(true);
            appointment.setStatus("Checked In");
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }
    
    public PatientAppointment updateStatus(Long id, String status) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setStatus(status);
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }

    public PatientAppointment updateDiagnosis(Long id, String diagnosis) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setDiagnosis(diagnosis);
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }

    // Delete an appointment and re-order the numbers for other patients in that same slot.
    @org.springframework.transaction.annotation.Transactional
    public void deleteAppointment(Long id) {
        Optional<PatientAppointment> appointmentOpt = appointmentRepository.findById(id);
        if (!appointmentOpt.isPresent()) {
            throw new RuntimeException("Appointment not found with id " + id);
        }

        PatientAppointment appointment = appointmentOpt.get();
        Long doctorId = appointment.getDoctor() != null ? appointment.getDoctor().getId() : null;
        String doctorName = appointment.getDoctor() != null ? appointment.getDoctor().getName() : null;
        String date = appointment.getAppointmentDate();
        String time = appointment.getAppointmentTime();
        Integer deletedNo = appointment.getAppointmentNo();

        // 1. Delete associated General Fee(s)
        if (appointment.getPatient() != null && date != null && doctorName != null && deletedNo != null && time != null) {
            String patientId = appointment.getPatient().getPatientId();
            List<com.hms.Backend.receptionist.model.GeneralFee> fees = generalFeeRepository.findByPatientIdAndDateAndDoctorNameAndAppointmentNoAndTime(patientId, date, doctorName, deletedNo, time);
            if (fees != null && !fees.isEmpty()) {
                generalFeeRepository.deleteAll(fees);
            }
        }

        // 2. Delete the Appointment
        appointmentRepository.deleteById(id);

        // 3. Reorder remaining appointments in the same shift
        if (doctorId != null && date != null && time != null && deletedNo != null) {
            String normalizedTime = normalizeTime(time);
            Optional<com.hms.Backend.admin.model.AdminDoctorFeeConfig> configOpt = configRepository.findByDoctorNameIgnoreCase(doctorName);
            if (configOpt.isPresent()) {
                java.time.LocalDate localDate = java.time.LocalDate.parse(date);
                String dayOfWeek = localDate.getDayOfWeek().getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.ENGLISH);
                for (com.hms.Backend.admin.model.AdminDoctorDutyDay day : configOpt.get().getDutyDays()) {
                    if (day.getDayOfWeek().equalsIgnoreCase(dayOfWeek)) {
                        for (com.hms.Backend.admin.model.AdminDoctorDutySlot slot : day.getSlots()) {
                            String start = normalizeTime(slot.getStartTime());
                            String end = normalizeTime(slot.getEndTime());
                            if (isTimeBetween(normalizedTime, start, end)) {
                                List<PatientAppointment> apps = appointmentRepository.findByDoctor_IdAndAppointmentDate(doctorId, date);
                                apps.stream()
                                    .filter(a -> isTimeBetween(normalizeTime(a.getAppointmentTime()), start, end))
                                    .filter(a -> a.getAppointmentNo() > deletedNo)
                                    .forEach(a -> {
                                        a.setAppointmentNo(a.getAppointmentNo() - 1);
                                        appointmentRepository.save(a);
                                    });
                                
                                List<com.hms.Backend.receptionist.model.GeneralFee> gfees = generalFeeRepository.findByDoctorNameAndDate(doctorName, date);
                                if (gfees != null) {
                                    gfees.stream()
                                        .filter(f -> isTimeBetween(normalizeTime(f.getTime()), start, end))
                                        .filter(f -> f.getAppointmentNo() != null && f.getAppointmentNo() > deletedNo)
                                        .forEach(f -> {
                                            f.setAppointmentNo(f.getAppointmentNo() - 1);
                                            generalFeeRepository.save(f);
                                        });
                                }
                                return;
                            }
                        }
                    }
                }
            }
            appointmentRepository.decrementAppointmentNo(doctorId, date, time, deletedNo);
            generalFeeRepository.decrementAppointmentNo(doctorName, date, time, deletedNo);
        }
    }

    // Get the next appointment number (Token) for a doctor on a specific date and time.
    public Integer getNextAppointmentNo(Long doctorId, String date, String time) {
        String normalizedRequestedTime = normalizeTime(time);
        String doctorName = doctorRepository.findById(doctorId).map(com.hms.Backend.admin.model.Doctor::getName).orElse("");
        if (doctorName.isEmpty()) {
            long count = appointmentRepository.countByDoctor_IdAndAppointmentDateAndAppointmentTime(doctorId, date, time);
            return (int) (count + 1);
        }

        Optional<com.hms.Backend.admin.model.AdminDoctorFeeConfig> configOpt = configRepository.findByDoctorNameIgnoreCase(doctorName);
        if (configOpt.isPresent()) {
            java.time.LocalDate localDate = java.time.LocalDate.parse(date);
            String dayOfWeek = localDate.getDayOfWeek().getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.ENGLISH);
            for (com.hms.Backend.admin.model.AdminDoctorDutyDay day : configOpt.get().getDutyDays()) {
                if (day.getDayOfWeek().equalsIgnoreCase(dayOfWeek)) {
                    for (com.hms.Backend.admin.model.AdminDoctorDutySlot slot : day.getSlots()) {
                        if (isTimeBetween(normalizedRequestedTime, normalizeTime(slot.getStartTime()), normalizeTime(slot.getEndTime()))) {
                            List<PatientAppointment> apps = appointmentRepository.findByDoctor_IdAndAppointmentDate(doctorId, date);
                            String start = normalizeTime(slot.getStartTime());
                            String end = normalizeTime(slot.getEndTime());
                            long count = apps.stream()
                                    .filter(a -> isTimeBetween(normalizeTime(a.getAppointmentTime()), start, end))
                                    .count();
                            return (int) (count + 1);
                        }
                    }
                }
            }
        }
        long count = appointmentRepository.countByDoctor_IdAndAppointmentDateAndAppointmentTime(doctorId, date, time);
        return (int) (count + 1);
    }

    private boolean isTimeBetween(String target, String start, String end) {
        if (target.isEmpty() || start.isEmpty() || end.isEmpty()) return false;
        return target.compareTo(start) >= 0 && target.compareTo(end) <= 0;
    }

    private String normalizeTime(String time) {
        if (time == null || time.trim().isEmpty()) return "";
        try {
            String t = time.trim().toUpperCase();
            if (t.contains("AM") || t.contains("PM")) {
                String modifier = t.contains("PM") ? "PM" : "AM";
                String hmPart = t.replace("AM", "").replace("PM", "").trim();
                String[] parts = hmPart.split(":");
                int h = Integer.parseInt(parts[0]);
                String m = parts.length > 1 ? parts[1] : "00";
                if (modifier.equals("PM") && h < 12) h += 12;
                if (modifier.equals("AM") && h == 12) h = 0;
                return String.format("%02d:%s", h, m);
            }
            String[] parts = t.split(":");
            int h = Integer.parseInt(parts[0]);
            String m = parts.length > 1 ? parts[1] : "00";
            return String.format("%02d:%s", h, m);
        } catch (Exception e) {
            return time;
        }
    }

    // Check how many slots are still free for a doctor's specific time shift.
    public Integer getRemainingSlots(Long doctorId, String doctorName, String date, String time) {
        java.time.LocalDate localDate = java.time.LocalDate.parse(date);
        String dayOfWeek = localDate.getDayOfWeek().getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.ENGLISH);
        String normalizedRequestedTime = normalizeTime(time);

        Optional<com.hms.Backend.admin.model.AdminDoctorFeeConfig> configOpt = configRepository.findByDoctorNameIgnoreCase(doctorName);
        if (configOpt.isPresent()) {
            com.hms.Backend.admin.model.AdminDoctorFeeConfig config = configOpt.get();
            for (com.hms.Backend.admin.model.AdminDoctorDutyDay day : config.getDutyDays()) {
                if (day.getDayOfWeek().equalsIgnoreCase(dayOfWeek)) {
                    for (com.hms.Backend.admin.model.AdminDoctorDutySlot slot : day.getSlots()) {
                        String start = normalizeTime(slot.getStartTime());
                        String end = normalizeTime(slot.getEndTime());
                        if (isTimeBetween(normalizedRequestedTime, start, end)) {
                            int max = slot.getMaxSlots() != null ? slot.getMaxSlots() : 10;
                            List<PatientAppointment> apps = appointmentRepository.findByDoctor_IdAndAppointmentDate(doctorId, date);
                            long current = apps.stream()
                                    .filter(a -> isTimeBetween(normalizeTime(a.getAppointmentTime()), start, end))
                                    .count();
                            return (int) Math.max(0, max - current);
                        }
                    }
                }
            }
        }
        List<PatientAppointment> apps = appointmentRepository.findByDoctor_IdAndAppointmentDate(doctorId, date);
        long current = apps.stream()
                .filter(a -> normalizeTime(a.getAppointmentTime()).equals(normalizedRequestedTime))
                .count();
        return (int) Math.max(0, 10 - current);
    }
}
