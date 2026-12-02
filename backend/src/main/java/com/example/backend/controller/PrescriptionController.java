
package com.example.backend.controller;

import com.example.backend.entity.Prescription;
import com.example.backend.service.PrescriptionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/prescriptions")
public class PrescriptionController {

    private final PrescriptionService prescriptionService;

    public PrescriptionController(PrescriptionService prescriptionService) {
        this.prescriptionService = prescriptionService;
    }

    @PostMapping("/{consultationId}")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> createPrescription(
            @PathVariable Long consultationId,
            @RequestBody Map<String, Object> request,
            Authentication authentication) {
        try {
            Integer duration = null;
            Object value = request.get("durationDays");

            if (value != null) {
                if (!(value instanceof Number)) {
                    return ResponseEntity.badRequest()
                            .body(Map.of("error", "durationDays must be a number"));
                }
                duration = ((Number) value).intValue();
            }

            Prescription prescription = prescriptionService.createPrescription(
                    consultationId,
                    authentication.getName(),
                    (String) request.get("medicationName"),
                    (String) request.get("dosage"),
                    (String) request.get("frequency"),
                    duration,
                    (String) request.get("instructions")
            );

            prescription.setConsultation(null);
            return ResponseEntity.status(HttpStatus.CREATED).body(prescription);

        } catch (AccessDeniedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", e.getMessage()));
        } catch (IllegalArgumentException | ClassCastException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Invalid prescription: " + e.getMessage()));
        }
    }

    @GetMapping("/patient")
    @PreAuthorize("hasRole('PATIENT')")
    public List<Prescription> getPatientPrescriptions(
            Authentication authentication) {
        List<Prescription> prescriptions =
                prescriptionService.getPatientPrescriptions(authentication.getName());
        prescriptions.forEach(p -> p.setConsultation(null));
        return prescriptions;
    }

    @GetMapping("/doctor")
    @PreAuthorize("hasRole('DOCTOR')")
    public List<Prescription> getDoctorPrescriptions(
            Authentication authentication) {
        List<Prescription> prescriptions =
                prescriptionService.getDoctorPrescriptions(authentication.getName());
        prescriptions.forEach(p -> p.setConsultation(null));
        return prescriptions;
    }

    @GetMapping("/consultation/{consultationId}")
    @PreAuthorize("hasAnyRole('DOCTOR','PATIENT')")
    public ResponseEntity<?> getConsultationPrescriptions(
            @PathVariable Long consultationId,
            Authentication authentication) {
        try {
            List<Prescription> prescriptions =
                    prescriptionService.getConsultationPrescriptions(
                            consultationId, authentication.getName());
            prescriptions.forEach(p -> p.setConsultation(null));
            return ResponseEntity.ok(prescriptions);
        } catch (AccessDeniedException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }
}
