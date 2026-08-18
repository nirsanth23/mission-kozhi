package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "consultation_rooms")
@Getter
@Setter
public class ConsultationRoom {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_number", nullable = false, unique = true, length = 50)
    private String roomNumber;

    @Column(name = "doctor_id")
    private String doctorId;

    @Column(name = "doctor_name")
    private String doctorName = "Unassigned";

    @Column(name = "department_id")
    private Long departmentId;

    @Column(name = "status", length = 20)
    private String status = "Active";

    public ConsultationRoom() {}

    public ConsultationRoom(String roomNumber) {
        this.roomNumber = roomNumber;
    }
}
