
package com.example.backend.controller;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.example.backend.entity.Appointment;
import com.example.backend.enums.AppointmentStatus;
import com.example.backend.service.AppointmentService;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @PostMapping
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<?> bookAppointment(
            @RequestBody Map<String, String> request,
            Authentication authentication) {
        try {
            Long doctorId = Long.parseLong(request.get("doctorId"));
            LocalDateTime dateTime =
                    LocalDateTime.parse(request.get("appointmentDateTime"));

            Appointment appointment = appointmentService.bookAppointment(
                    authentication.getName(),
                    doctorId,
                    dateTime,
                    request.get("reason"));

            return ResponseEntity.ok(toResponse(appointment));
        } catch (IllegalArgumentException | NullPointerException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/patient")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<?> getPatientAppointments(
            Authentication authentication) {

        return ResponseEntity.ok(
                appointmentService.findPatientAppointments(
                        authentication.getName())
                        .stream()
                        .map(this::toResponse)
                        .toList());
    }

    @GetMapping("/doctor")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> getDoctorAppointments(
            Authentication authentication) {

        return ResponseEntity.ok(
                appointmentService.findDoctorAppointments(
                        authentication.getName())
                        .stream()
                        .map(this::toResponse)
                        .toList());
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        Appointment appointment = appointmentService.findById(id)
                .orElse(null);

        if (appointment == null) {
            return ResponseEntity.notFound().build();
        }

        if (!appointment.getDoctor().getUser().getUsername()
                .equals(authentication.getName())) {
            return ResponseEntity.status(403).body("Access denied");
        }

        try {
            AppointmentStatus status =
                    AppointmentStatus.valueOf(request.get("status"));

            if (status != AppointmentStatus.CONFIRMED
                    && status != AppointmentStatus.COMPLETED
                    && status != AppointmentStatus.CANCELLED) {
                return ResponseEntity.badRequest()
                        .body("Invalid appointment status");
            }

            appointment.setStatus(status);
            return ResponseEntity.ok(
                    toResponse(appointmentService.save(appointment)));
        } catch (IllegalArgumentException | NullPointerException e) {
            return ResponseEntity.badRequest()
                    .body("Invalid appointment status");
        }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<?> cancelAppointment(
            @PathVariable Long id,
            Authentication authentication) {

        Appointment appointment = appointmentService.findById(id)
                .orElse(null);

        if (appointment == null) {
            return ResponseEntity.notFound().build();
        }

        if (!appointment.getPatient().getUser().getUsername()
                .equals(authentication.getName())) {
            return ResponseEntity.status(403).body("Access denied");
        }

        if (appointment.getStatus() == AppointmentStatus.COMPLETED
                || appointment.getStatus() == AppointmentStatus.CANCELLED) {
            return ResponseEntity.badRequest()
                    .body("Appointment cannot be cancelled");
        }

        appointment.setStatus(AppointmentStatus.CANCELLED);
        appointmentService.save(appointment);

        return ResponseEntity.ok("Appointment cancelled");
    }

    private Map<String, Object> toResponse(Appointment appointment) {
        Map<String, Object> response = new LinkedHashMap<>();

        response.put("id", appointment.getId());
        response.put("appointmentDateTime",
                appointment.getAppointmentDateTime());
        response.put("reason", appointment.getReason());
        response.put("status", appointment.getStatus());
        response.put("createdAt", appointment.getCreatedAt());
        response.put("patientUsername",
                appointment.getPatient().getUser().getUsername());
        response.put("patientName",
                appointment.getPatient().getUser().getFullName());
        response.put("doctorUsername",
                appointment.getDoctor().getUser().getUsername());
        response.put("doctorName",
                appointment.getDoctor().getUser().getFullName());

        return response;
    }
}
