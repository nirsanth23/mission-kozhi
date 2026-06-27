package com.hms.Backend.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.core.annotation.Order;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
@Order(20) // Ensure it runs after other seeders like NurseInventorySeeder
public class PatientAppointmentSeeder implements CommandLineRunner {

    private final PatientAppointmentRepository appointmentRepository;
    private final PatientRegistrationRepository patientRegistrationRepository;
    private final DoctorRepository doctorRepository;

    @Override
    public void run(String... args) {
        if (appointmentRepository.count() == 0) {
            log.info("Seeding default patient appointments...");
            List<PatientRegistration> patients = patientRegistrationRepository.findAll();
            if (patients.isEmpty()) {
                log.info("No registered patients found for appointment seeding.");
                return;
            }

            List<Doctor> doctors = doctorRepository.findAll();
            if (doctors.isEmpty()) {
                log.info("No registered doctors found in the database. Skipping appointment seeding.");
                return;
            }

            int idCounter = 1;
            for (int i = 0; i < patients.size(); i++) {
                PatientRegistration patient = patients.get(i);
                Doctor doctor = doctors.get(i % doctors.size());

                PatientAppointment appt = new PatientAppointment();
                appt.setAppointmentId("API" + idCounter++);
                appt.setPatientId(patient.getPatientId());
                appt.setPatientName(patient.getName());
                appt.setDoctorName(doctor.getName());
                appt.setAppointmentDate("2026-06-26");
                appt.setAppointmentTime("10:" + String.format("%02d", (10 + i * 5) % 60) + " AM");
                appt.setStatus("Scheduled");
                appt.setDepartment(doctor.getSpecialization() != null ? doctor.getSpecialization() : "General Medicine");
                appt.setConsultationType("General Consultation");
                appt.setPriority(i % 3 == 0 ? "Critical" : (i % 2 == 0 ? "Urgent" : "Routine"));
                appt.setNotes("Scheduled general patient review and therapy alignment.");
                
                appointmentRepository.save(appt);
            }
            log.info("Successfully seeded " + (idCounter - 1) + " patient appointments!");
        }
    }
}
