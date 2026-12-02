package com.example.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class HealthScreeningResponse {

    private Long id;
    private String username;
    private Integer age;
    private Integer systolicBloodPressure;
    private Integer diastolicBloodPressure;
    private Double bloodGlucose;
    private String glucoseMeasurementType;
    private String symptoms;
    private List<String> riskFlags;
    private String status;
    private String aiRecommendation;
    private String aiStatus;
    private LocalDateTime screeningDate;
}