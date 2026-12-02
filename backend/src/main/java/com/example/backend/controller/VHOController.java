
package com.example.backend.controller;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.example.backend.dto.PatientResponse;
import com.example.backend.dto.HealthScreeningRequest;
import com.example.backend.dto.HealthScreeningResponse;
import com.example.backend.entity.Patient;
import com.example.backend.entity.Prescription;
import com.example.backend.entity.User;
import com.example.backend.enums.Role;
import com.example.backend.service.*;

@RestController
@RequestMapping("/api/vho")
@PreAuthorize("hasRole('VHO')")
public class VHOController {

    private final PatientService patientService;
    private final UserService userService;
    private final MedicalHistoryService medicalHistoryService;
    private final MedicalReportService medicalReportService;
    private final AppointmentService appointmentService;
    private final ConsultationService consultationService;
    private final PrescriptionService prescriptionService;
    private final HealthRiskAssessmentService healthRiskAssessmentService;
    private final HealthScreeningService healthScreeningService;
    private final VHODashboardService vhoDashboardService;

    public VHOController(
            PatientService patientService,
            UserService userService,
            MedicalHistoryService medicalHistoryService,
            MedicalReportService medicalReportService,
            AppointmentService appointmentService,
            ConsultationService consultationService,
            PrescriptionService prescriptionService,
            HealthRiskAssessmentService healthRiskAssessmentService,
            HealthScreeningService healthScreeningService,
            VHODashboardService vhoDashboardService) {
        this.patientService = patientService;
        this.userService = userService;
        this.medicalHistoryService = medicalHistoryService;
        this.medicalReportService = medicalReportService;
        this.appointmentService = appointmentService;
        this.consultationService = consultationService;
        this.prescriptionService = prescriptionService;
        this.healthRiskAssessmentService = healthRiskAssessmentService;
        this.healthScreeningService = healthScreeningService;
        this.vhoDashboardService = vhoDashboardService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard() {
        return ResponseEntity.ok(vhoDashboardService.getDashboard());
    }

    @GetMapping("/patients")
    public ResponseEntity<List<PatientResponse>> getAllPatients() {
        List<PatientResponse> patients = patientService.findAllPatients()
                .stream()
                .map(this::toPatientResponse)
                .toList();

        return ResponseEntity.ok(patients);
    }

    @PostMapping("/patients")
    public ResponseEntity<?> registerPatient(
            @RequestBody Map<String, Object> request) {
        try {
            String username = (String) request.get("username");
            String password = (String) request.get("password");
            String fullName = (String) request.get("fullName");
            String email = (String) request.get("email");

            if (username == null || username.isBlank()
                    || password == null || password.length() < 8
                    || fullName == null || fullName.isBlank()
                    || email == null || email.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error",
                        "Username, password (minimum 8 characters), fullName and email are required"));
            }

            if (userService.usernameExists(username)) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Username already exists"));
            }

            if (userService.emailExists(email)) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Email already exists"));
            }

            User user = new User();
            user.setUsername(username);
            user.setPassword(password);
            user.setEmail(email);
            user.setFullName(fullName);
            user.setRole(Role.PATIENT);
            user = userService.saveUser(user);

            Patient patient = new Patient();
            patient.setUser(user);

            Object dob = request.get("dateOfBirth");
            if (dob != null && !dob.toString().isBlank()) {
                patient.setDateOfBirth(LocalDate.parse(dob.toString()));
            }

            patient.setGender((String) request.get("gender"));
            patient.setPhone((String) request.get("phone"));
            patient.setAddress((String) request.get("address"));
            patient.setBloodGroup((String) request.get("bloodGroup"));
            patient.setEmergencyContact(
                    (String) request.get("emergencyContact"));

            patientService.savePatient(patient);

            return ResponseEntity.status(201).body(toPatientResponse(patient));

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(
                    Map.of("error",
                            "Unable to register patient: " + e.getMessage()));
        }
    }

    @GetMapping("/patients/{username}")
    public ResponseEntity<?> getPatient(@PathVariable String username) {
        return patientService.findByUsername(username)
                .<ResponseEntity<?>>map(
                        p -> ResponseEntity.ok(toPatientResponse(p)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/patients/{username}/medical-history")
    public ResponseEntity<?> getMedicalHistory(
            @PathVariable String username) {
        if (patientService.findByUsername(username).isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(
                medicalHistoryService.findByUsername(username));
    }

    @GetMapping("/patients/{username}/reports")
    public ResponseEntity<?> getMedicalReports(
            @PathVariable String username) {
        if (patientService.findByUsername(username).isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(
                medicalReportService.findByUsername(username));
    }

    @GetMapping("/patients/{username}/appointments")
    public ResponseEntity<?> getAppointments(
            @PathVariable String username) {
        if (patientService.findByUsername(username).isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(
                appointmentService.findPatientAppointments(username));
    }

    @GetMapping("/appointments")
    public ResponseEntity<?> getAllAppointments() {
        return ResponseEntity.ok(
                appointmentService.findAllAppointments());
    }

    @GetMapping("/patients/{username}/consultations")
    public ResponseEntity<?> getConsultations(
            @PathVariable String username) {
        if (patientService.findByUsername(username).isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        var consultations =
                consultationService.findPatientConsultations(username);
        consultations.forEach(c -> c.setAppointment(null));
        return ResponseEntity.ok(consultations);
    }

    @GetMapping("/patients/{username}/prescriptions")
    public ResponseEntity<?> getPrescriptions(
            @PathVariable String username) {
        if (patientService.findByUsername(username).isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        List<Prescription> prescriptions =
                prescriptionService.getPatientPrescriptions(username);

        prescriptions.forEach(p -> p.setConsultation(null));
        return ResponseEntity.ok(prescriptions);
    }

    @GetMapping("/patients/{username}/summary")
    public ResponseEntity<?> getPatientSummary(
            @PathVariable String username) {
        var patientOptional = patientService.findByUsername(username);

        if (patientOptional.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Patient patient = patientOptional.get();

        var history = medicalHistoryService.findByUsername(username);
        var reports = medicalReportService.findByUsername(username);
        var appointments =
                appointmentService.findPatientAppointments(username);
        var consultations =
                consultationService.findPatientConsultations(username);
        var prescriptions =
                prescriptionService.getPatientPrescriptions(username);
        var screenings =
                healthScreeningService.getScreeningHistory(username);

        consultations.forEach(c -> c.setAppointment(null));
        prescriptions.forEach(p -> p.setConsultation(null));

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("profile", toPatientResponse(patient));
        summary.put("medicalHistory", history);
        summary.put("medicalReports", reports);
        summary.put("appointments", appointments);
        summary.put("consultations", consultations);
        summary.put("prescriptions", prescriptions);
        summary.put("healthScreenings", screenings);

        return ResponseEntity.ok(summary);
    }

    @GetMapping("/patients/{username}/risk-assessment")
    public ResponseEntity<?> getRiskAssessment(
            @PathVariable String username) {
        if (patientService.findByUsername(username).isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(
                healthRiskAssessmentService.assess(username));
    }

    @PostMapping("/patients/{username}/screening")
    public ResponseEntity<?> screenPatient(
            @PathVariable String username,
            @Valid @RequestBody HealthScreeningRequest request) {

        if (patientService.findByUsername(username).isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        try {
            return ResponseEntity.ok(
                    healthScreeningService.screen(username, request));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/patients/{username}/screenings")
    public ResponseEntity<?> getScreeningHistory(
            @PathVariable String username) {

        if (patientService.findByUsername(username).isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(
                healthScreeningService.getScreeningHistory(username));
    }

    @GetMapping("/screenings")
    public ResponseEntity<List<HealthScreeningResponse>> getAllScreenings() {
        return ResponseEntity.ok(
                healthScreeningService.getAllScreenings());
    }

    private PatientResponse toPatientResponse(Patient patient) {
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
