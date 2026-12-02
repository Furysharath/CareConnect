package com.example.backend.dto;

import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class HealthScreeningRequest {

    @NotNull
    @Min(0)
    private Integer age;

    @Positive
    private Integer systolicBloodPressure;

    @Positive
    private Integer diastolicBloodPressure;

    @Positive
    private Double bloodGlucose;

    private String glucoseMeasurementType;

    @Size(max = 1000)
    private String symptoms;
}