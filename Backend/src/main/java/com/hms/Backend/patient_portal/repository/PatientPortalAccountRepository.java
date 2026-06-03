package com.hms.Backend.patient_portal.repository;

import com.hms.Backend.patient_portal.model.PatientPortalAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PatientPortalAccountRepository extends JpaRepository<PatientPortalAccount, Long> {

    // Used to check for duplicate email before registration
    Optional<PatientPortalAccount> findByEmail(String email);

    // Used during email verification and set-password flows
    Optional<PatientPortalAccount> findByEmailVerificationToken(String token);

    // Used to check if a portal account already exists for a given patient
    Optional<PatientPortalAccount> findByPatientId(String patientId);

    // Used for forgot/reset password flows
    Optional<PatientPortalAccount> findByResetPasswordToken(String token);
}
