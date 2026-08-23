package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.RescheduleCancel;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.RescheduleCancelRepository;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
public class RescheduleCancelService {

    @Autowired
    private RescheduleCancelRepository rescheduleCancelRepository;

    @Autowired
    private PatientAppointmentRepository appointmentRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.ConsultationBillingRepository billingRepository;

    @Transactional
    public RescheduleCancel createLog(RescheduleCancel log) {
        // Save the log record first
        RescheduleCancel savedLog = rescheduleCancelRepository.save(log);

        // Update the target appointment
        Optional<PatientAppointment> apptOpt = appointmentRepository.findById(log.getAppointmentId());
        if (apptOpt.isPresent()) {
            PatientAppointment appt = apptOpt.get();
            if ("RESCHEDULE".equalsIgnoreCase(log.getAction())) {
                if (log.getNewDate() != null && !log.getNewDate().trim().isEmpty()) {
                    appt.setAppointmentDate(log.getNewDate());
                }
                if (log.getNewTime() != null && !log.getNewTime().trim().isEmpty()) {
                    appt.setAppointmentTime(log.getNewTime());
                }
                if (log.getRescheduleNotes() != null) {
                    appt.setNotes(log.getRescheduleNotes());
                }
                if (log.getNewDoctorName() != null && !log.getNewDoctorName().trim().isEmpty()) {
                    appt.setDoctorName(log.getNewDoctorName());
                }
                if (log.getNewDepartment() != null && !log.getNewDepartment().trim().isEmpty()) {
                    appt.setDepartment(log.getNewDepartment());
                }

                // When rescheduled, we make sure it is not Cancelled anymore
                appt.setStatus("Scheduled");
                appt.setScheduledAt(java.time.LocalDateTime.now());
                
                // Assign a new queue number for the new slot
                Integer maxQueue = appointmentRepository.findMaxQueueNumber(appt.getDoctorName(), appt.getAppointmentDate(), appt.getAppointmentTime());
                appt.setQueueNumber(maxQueue + 1);
            } else if ("CANCEL".equalsIgnoreCase(log.getAction())) {
                appt.setStatus("Cancelled");
                appt.setQueueNumber(null);
                try {
                    Optional<com.hms.Backend.receptionist.model.ConsultationBilling> billingOpt = billingRepository.findByAppointmentId(appt.getAppointmentId());
                    if (billingOpt.isPresent()) {
                        com.hms.Backend.receptionist.model.ConsultationBilling billing = billingOpt.get();
                        if (!"Paid".equalsIgnoreCase(billing.getStatus()) && !"Completed".equalsIgnoreCase(billing.getStatus())) {
                            billing.setStatus("Cancelled");
                            billingRepository.save(billing);
                        }
                    }
                } catch (Exception ignored) {}
            }
            appointmentRepository.save(appt);
        }
        return savedLog;
    }

    public List<RescheduleCancel> getLogsByAppointment(String appointmentId) {
        return rescheduleCancelRepository.findByAppointmentId(appointmentId);
    }
}
