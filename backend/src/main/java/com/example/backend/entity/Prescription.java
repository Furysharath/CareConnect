
package com.example.backend.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "prescriptions")
@Getter
@Setter
public class Prescription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "consultation_id", nullable = false)
    private Consultation consultation;

    @Column(nullable = false, length = 200)
    private String medicationName;

    @Column(length = 200)
    private String dosage;

    @Column(length = 200)
    private String frequency;

    private Integer durationDays;

    @Column(length = 1000)
    private String instructions;

    private LocalDate prescribedDate;

    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (prescribedDate == null) {
            prescribedDate = LocalDate.now();
        }
        createdAt = LocalDateTime.now();
    }
}
