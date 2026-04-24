package com.hms.Backend.doctor.dto;

import java.time.LocalDateTime;

public class DoctorVisitPrescriptionSummaryDto {

    private Long id;
    private String status;
    private String notes;
    private LocalDateTime createdAt;
    private Integer itemCount;
    private java.util.List<DoctorVisitPrescriptionItemDto> items;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public Integer getItemCount() {
        return itemCount;
    }

    public void setItemCount(Integer itemCount) {
        this.itemCount = itemCount;
    }

    public java.util.List<DoctorVisitPrescriptionItemDto> getItems() {
        return items;
    }

    public void setItems(java.util.List<DoctorVisitPrescriptionItemDto> items) {
        this.items = items;
    }
}
