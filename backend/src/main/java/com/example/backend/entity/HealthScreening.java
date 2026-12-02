
package com.example.backend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "health_screenings")
@Getter
@Setter
public class HealthScreening {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    private Integer age;

    private Integer systolicBloodPressure;

    private Integer diastolicBloodPressure;

    private Double bloodGlucose;

    private String glucoseMeasurementType;

    @Column(length = 1000)
    private String symptoms;

    @Column(columnDefinition = "TEXT")
    private String riskFlags;

    private String status;

    @Column(columnDefinition = "TEXT")
    private String aiRecommendation;

    private String aiStatus;

    private LocalDateTime screeningDate;

    @PrePersist
    public void prePersist() {
        if (screeningDate == null) {
            screeningDate = LocalDateTime.now();
        }
    }
}
