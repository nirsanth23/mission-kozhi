package com.hms.Backend.doctor.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "doctor_lab_request_items")
public class DoctorLabRequestItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id", nullable = false)
    private DoctorLabRequest request;

    @Column(nullable = false, length = 40)
    private String testCode;

    @Column(nullable = false, length = 180)
    private String testName;

    @Column(nullable = false, length = 80)
    private String requestedBefore;

    @Column(nullable = false, length = 500)
    private String specification;

    @Column(nullable = false)
    private Boolean emergency = false;

    public DoctorLabRequestItem() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public DoctorLabRequest getRequest() {
        return request;
    }

    public void setRequest(DoctorLabRequest request) {
        this.request = request;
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
