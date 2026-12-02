
package com.example.backend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.entity.MedicalHistory;
import com.example.backend.entity.Patient;
import com.example.backend.repository.PatientRepository;
import com.example.backend.service.MedicalHistoryService;

@RestController
@RequestMapping("/api/patient/medical-history")
@PreAuthorize("hasRole('PATIENT')")
public class MedicalHistoryController {

    private final MedicalHistoryService medicalHistoryService;
    private final PatientRepository patientRepository;

    public MedicalHistoryController(
            MedicalHistoryService medicalHistoryService,
            PatientRepository patientRepository) {
        this.medicalHistoryService = medicalHistoryService;
        this.patientRepository = patientRepository;
    }

    @PostMapping
    public ResponseEntity<?> addHistory(
            @RequestBody MedicalHistory history,
            Authentication authentication) {

        Patient patient = patientRepository
                .findByUserUsername(authentication.getName())
                .orElse(null);

        if (patient == null) {
            return ResponseEntity.notFound().build();
        }

        history.setId(null);
        history.setPatient(patient);
        history.setCreatedAt(null);

        return ResponseEntity.ok(
                medicalHistoryService.save(history)
        );
    }

    @GetMapping
    public ResponseEntity<List<MedicalHistory>> getHistory(
            Authentication authentication) {

        return ResponseEntity.ok(
                medicalHistoryService.findByUsername(
                        authentication.getName())
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteHistory(
            @PathVariable Long id,
            Authentication authentication) {

        MedicalHistory history = medicalHistoryService
                .findById(id)
                .orElse(null);

        if (history == null) {
            return ResponseEntity.notFound().build();
        }

        if (!history.getPatient().getUser().getUsername()
                .equals(authentication.getName())) {
            return ResponseEntity.status(403)
                    .body("Access denied");
        }

        medicalHistoryService.delete(history);

        return ResponseEntity.ok("Medical history deleted");
    }
}