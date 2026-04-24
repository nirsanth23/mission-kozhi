package com.hms.Backend.appointments.service;

import com.hms.Backend.appointments.model.Appointment;
import com.hms.Backend.appointments.repository.AppointmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class AppointmentService {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private com.hms.Backend.admin.repository.AdminDoctorFeeConfigRepository configRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.GeneralFeeRepository generalFeeRepository;

    public Appointment saveAppointment(Appointment appointment) {
        boolean isUpdate = appointment.getId() != null;
        String oldDate = null;
        if (isUpdate) {
            Optional<Appointment> existingOpt = appointmentRepository.findById(appointment.getId());
            if (existingOpt.isPresent()) {
                oldDate = existingOpt.get().getAppointmentDate();
            }
        }

        if (appointment.getDoctor() != null && appointment.getAppointmentDate() != null && appointment.getAppointmentTime() != null) {
            int remaining = getRemainingSlots(appointment.getDoctor().getId(), appointment.getDoctor().getName(), appointment.getAppointmentDate(), appointment.getAppointmentTime());
            if (remaining <= 0) {
                // If it evaluates to 0, either this is a new booking that's fully booked, or it's an update where it mistakenly counts itself. Keeping original check intact.
                throw new RuntimeException("No slots available for this time!");
            }
        }
        
        Appointment saved = appointmentRepository.save(appointment);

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

    public List<Appointment> getAllAppointments() {
        return appointmentRepository.findAll();
    }

    public List<Appointment> getAppointmentsByDoctor(Long doctorId) {
        return appointmentRepository.findByDoctor_Id(doctorId);
    }

    public Appointment updateArrivedStatus(Long id, Boolean arrived) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setArrived(arrived);
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }
    
    public Appointment updateStatus(Long id, String status) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setStatus(status);
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }

    public Appointment updateDiagnosis(Long id, String diagnosis) {
        return appointmentRepository.findById(id).map(appointment -> {
            appointment.setDiagnosis(diagnosis);
            return appointmentRepository.save(appointment);
        }).orElseThrow(() -> new RuntimeException("Appointment not found with id " + id));
    }

    @org.springframework.transaction.annotation.Transactional
    public void deleteAppointment(Long id) {
        Optional<Appointment> appointmentOpt = appointmentRepository.findById(id);
        if (!appointmentOpt.isPresent()) {
            throw new RuntimeException("Appointment not found with id " + id);
        }

        Appointment appointment = appointmentOpt.get();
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
            appointmentRepository.decrementAppointmentNo(doctorId, date, time, deletedNo);
        }

        // 4. Reorder remaining General Fees in the same shift
        if (doctorName != null && date != null && time != null && deletedNo != null) {
            generalFeeRepository.decrementAppointmentNo(doctorName, date, time, deletedNo);
        }
    }

    public Integer getNextAppointmentNo(Long doctorId, String date, String time) {
        long count = appointmentRepository.countByDoctor_IdAndAppointmentDateAndAppointmentTime(doctorId, date, time);
        return (int) (count + 1);
    }

    private String normalizeTime(String time) {
        if (time == null || time.trim().isEmpty()) return "";
        try {
            String t = time.trim().toUpperCase();
            // Handle cases like "10:00 AM", "03:00 PM", "3:00 PM"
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
            // Handle 24h format "15:00", "9:00" -> "09:00"
            String[] parts = t.split(":");
            int h = Integer.parseInt(parts[0]);
            String m = parts.length > 1 ? parts[1] : "00";
            return String.format("%02d:%s", h, m);
        } catch (Exception e) {
            return time; // Fallback to original if parsing fails
        }
    }

    public Integer getRemainingSlots(Long doctorId, String doctorName, String date, String time) {
        // Find the day of week for the given date
        java.time.LocalDate localDate = java.time.LocalDate.parse(date);
        String dayOfWeek = localDate.getDayOfWeek().getDisplayName(java.time.format.TextStyle.FULL, java.util.Locale.ENGLISH);

        String normalizedRequestedTime = normalizeTime(time);

        Optional<com.hms.Backend.admin.model.AdminDoctorFeeConfig> configOpt = configRepository.findByDoctorNameIgnoreCase(doctorName);
        if (configOpt.isPresent()) {
            com.hms.Backend.admin.model.AdminDoctorFeeConfig config = configOpt.get();
            for (com.hms.Backend.admin.model.AdminDoctorDutyDay day : config.getDutyDays()) {
                if (day.getDayOfWeek().equalsIgnoreCase(dayOfWeek)) {
                    for (com.hms.Backend.admin.model.AdminDoctorDutySlot slot : day.getSlots()) {
                        String normalizedSlotStartTime = normalizeTime(slot.getStartTime());
                        if (normalizedSlotStartTime.equals(normalizedRequestedTime)) {
                            int max = slot.getMaxSlots() != null ? slot.getMaxSlots() : 10;
                            
                            // Re-fetch all appointments for this doctor/date and normalize their times to count correctly
                            List<Appointment> apps = appointmentRepository.findByDoctor_IdAndAppointmentDate(doctorId, date);
                            long current = apps.stream()
                                    .filter(a -> normalizeTime(a.getAppointmentTime()).equals(normalizedRequestedTime))
                                    .count();

                            return (int) Math.max(0, max - current);
                        }
                    }
                }
            }
        }
        
        // Default fallback if not found
        List<Appointment> apps = appointmentRepository.findByDoctor_IdAndAppointmentDate(doctorId, date);
        long current = apps.stream()
                .filter(a -> normalizeTime(a.getAppointmentTime()).equals(normalizedRequestedTime))
                .count();
        return (int) Math.max(0, 10 - current);
    }
}
