package com.hms.Backend.doctor.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "clinical_notes_attachments")
@Getter
@Setter
public class ClinicalNoteAttachment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "clinical_note_id", nullable = false)
    @JsonIgnore
    private ClinicalNoteObservation clinicalNote;

    @Column(nullable = false)
    private String fileName;

    @Column(nullable = false)
    private String fileType;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String fileData;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
