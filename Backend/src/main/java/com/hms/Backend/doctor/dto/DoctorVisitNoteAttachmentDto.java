package com.hms.Backend.doctor.dto;

public class DoctorVisitNoteAttachmentDto {

    private Long id;
    private String fileName;
    private String fileType;
    private String fileDataUrl;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getFileName() {
        return fileName;
    }

    public void setFileName(String fileName) {
        this.fileName = fileName;
    }

    public String getFileType() {
        return fileType;
    }

    public void setFileType(String fileType) {
        this.fileType = fileType;
    }

    public String getFileDataUrl() {
        return fileDataUrl;
    }

    public void setFileDataUrl(String fileDataUrl) {
        this.fileDataUrl = fileDataUrl;
    }
}
