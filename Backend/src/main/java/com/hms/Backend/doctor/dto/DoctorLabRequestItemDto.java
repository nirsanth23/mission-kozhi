package com.hms.Backend.doctor.dto;

public class DoctorLabRequestItemDto {

    private Long id;
    private String testCode;
    private String testName;
    private String requestedBefore;
    private String specification;
    private Boolean emergency;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTestCode() {
        return testCode;
    }

    public void setTestCode(String testCode) {
        this.testCode = testCode;
    }

    public String getTestName() {
        return testName;
    }

    public void setTestName(String testName) {
        this.testName = testName;
    }

    public String getRequestedBefore() {
        return requestedBefore;
    }

    public void setRequestedBefore(String requestedBefore) {
        this.requestedBefore = requestedBefore;
    }

    public String getSpecification() {
        return specification;
    }

    public void setSpecification(String specification) {
        this.specification = specification;
    }

    public Boolean getEmergency() {
        return emergency;
    }

    public void setEmergency(Boolean emergency) {
        this.emergency = emergency;
    }
}
