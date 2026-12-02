package com.example.backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.entity.Consultation;
import com.example.backend.service.ConsultationService;

@RestController
@RequestMapping("/api/consultations")
public class ConsultationController {

    private final ConsultationService consultationService;

    public ConsultationController(ConsultationService consultationService) {
        this.consultationService = consultationService;
    }

    @PostMapping("/{appointmentId}")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> createConsultation(
            @PathVariable Long appointmentId,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        try {
            Consultation consultation
                    = consultationService.createConsultation(
                            authentication.getName(),
                            appointmentId,
                            request.get("clinicalNotes"),
                            request.get("diagnosis"),
                            request.get("treatmentPlan"),
                            request.get("recommendations"));

            consultation.setAppointment(null);

            return ResponseEntity.status(201).body(consultation);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/patient")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<List<Consultation>> getPatientConsultations(
            Authentication authentication) {

        List<Consultation> consultations
                = consultationService.findPatientConsultations(
                        authentication.getName());

        consultations.forEach(c -> c.setAppointment(null));

        return ResponseEntity.ok(consultations);
    }

    @GetMapping("/doctor")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<List<Consultation>> getDoctorConsultations(
            Authentication authentication) {

        List<Consultation> consultations
                = consultationService.findDoctorConsultations(
                        authentication.getName());

        consultations.forEach(c -> c.setAppointment(null));

        return ResponseEntity.ok(consultations);
    }
}
