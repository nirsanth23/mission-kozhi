package com.hms.Backend.doctor.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "clinical_notes_and_observations")
@Getter
@Setter
public class ClinicalNoteObservation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_code", nullable = false)
    private String patientCode;

    @Column(name = "doctor_id", nullable = false)
    private String doctorId = "UNKNOWN";

    @Column(name = "doctor_name")
    private String doctorName;

    @Column(name = "note_text", columnDefinition = "TEXT")
    private String noteText;

    @OneToMany(mappedBy = "clinicalNote", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ClinicalNoteAttachment> attachments = new ArrayList<>();

    @CreationTimestamp
    private LocalDateTime createdAt;
    
    public void addAttachment(ClinicalNoteAttachment attachment) {
        attachments.add(attachment);
        attachment.setClinicalNote(this);
    }
}
