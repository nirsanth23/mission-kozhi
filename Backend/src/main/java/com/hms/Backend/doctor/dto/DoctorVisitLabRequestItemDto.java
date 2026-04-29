package com.hms.Backend.doctor.dto;

public class DoctorVisitLabRequestItemDto {

    private String testCode;
    private String testName;
    private String requestedBefore;
    private String specification;
    private Boolean emergency;
    private String status;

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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
