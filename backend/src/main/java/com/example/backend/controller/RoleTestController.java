package com.example.backend.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class RoleTestController {

    @GetMapping("/api/patient/test")
    @PreAuthorize("hasRole('PATIENT')")
    public String patientTest() {
        return "Patient access working";
    }

    @GetMapping("/api/doctor/test")
    @PreAuthorize("hasRole('DOCTOR')")
    public String doctorTest() {
        return "Doctor access working";
    }
}