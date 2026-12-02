
package com.example.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.dto.PatientResponse;
import com.example.backend.entity.Patient;
import com.example.backend.entity.User;
import com.example.backend.service.PatientService;
import com.example.backend.service.UserService;

@RestController
@RequestMapping("/api/patient")
@PreAuthorize("hasRole('PATIENT')")
public class PatientController {

    private final PatientService patientService;
    private final UserService userService;

    public PatientController(
            PatientService patientService,
            UserService userService) {
        this.patientService = patientService;
        this.userService = userService;
    }

    @PostMapping("/profile")
    public ResponseEntity<?> createProfile(
            @RequestBody Patient patient,
            Authentication authentication) {

        User user = userService
                .findByUsername(authentication.getName())
                .orElseThrow();

        if (patientService.findByUsername(user.getUsername()).isPresent()) {
            return ResponseEntity.badRequest()
                    .body("Patient profile already exists");
        }

        patient.setUser(user);

        return ResponseEntity.ok(
                toResponse(patientService.savePatient(patient))
        );
    }

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(Authentication authentication) {

        return patientService.findByUsername(authentication.getName())
                .map(patient -> ResponseEntity.ok(toResponse(patient)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(
            @RequestBody Patient updatedPatient,
            Authentication authentication) {

        return patientService
                .updatePatient(authentication.getName(), updatedPatient)
                .map(patient -> ResponseEntity.ok(toResponse(patient)))
                .orElse(ResponseEntity.notFound().build());
    }

    private PatientResponse toResponse(Patient patient) {

        PatientResponse response = new PatientResponse();

        response.setId(patient.getId());
        response.setUsername(patient.getUser().getUsername());
        response.setFullName(patient.getUser().getFullName());
        response.setEmail(patient.getUser().getEmail());
        response.setDateOfBirth(patient.getDateOfBirth());
        response.setGender(patient.getGender());
        response.setPhone(patient.getPhone());
        response.setAddress(patient.getAddress());
        response.setBloodGroup(patient.getBloodGroup());
        response.setEmergencyContact(patient.getEmergencyContact());

        return response;
    }
}
