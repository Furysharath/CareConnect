
package com.example.backend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.example.backend.entity.Doctor;
import com.example.backend.entity.User;
import com.example.backend.enums.Role;
import com.example.backend.repository.UserRepository;
import com.example.backend.service.AppointmentService;
import com.example.backend.service.DoctorService;
import com.example.backend.service.HealthScreeningService;
import com.example.backend.service.MedicalHistoryService;
import com.example.backend.service.MedicalReportService;
import com.example.backend.service.PatientService;
import com.example.backend.service.PrescriptionService;

@RestController
@RequestMapping("/api/doctors")
public class DoctorController {

    private final DoctorService doctorService;
    private final UserRepository userRepository;
    private final AppointmentService appointmentService;
    private final PatientService patientService;
    private final MedicalHistoryService medicalHistoryService;
    private final HealthScreeningService healthScreeningService;
    private final MedicalReportService medicalReportService;
    private final PrescriptionService prescriptionService;

    public DoctorController(
            DoctorService doctorService,
            UserRepository userRepository,
            AppointmentService appointmentService,
            PatientService patientService,
            MedicalHistoryService medicalHistoryService,
            HealthScreeningService healthScreeningService,
            MedicalReportService medicalReportService,
            PrescriptionService prescriptionService) {
        this.doctorService = doctorService;
        this.userRepository = userRepository;
        this.appointmentService = appointmentService;
        this.patientService = patientService;
        this.medicalHistoryService = medicalHistoryService;
        this.healthScreeningService = healthScreeningService;
        this.medicalReportService = medicalReportService;
        this.prescriptionService = prescriptionService;
    }

    @PostMapping("/profile")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> createProfile(
            @RequestBody Doctor doctor,
            Authentication authentication) {

        User user = userRepository.findByUsername(authentication.getName())
                .orElse(null);

        if (user == null || user.getRole() != Role.DOCTOR) {
            return ResponseEntity.status(403).body("Doctor account required");
        }

        if (doctorService.findByUsername(user.getUsername()).isPresent()) {
            return ResponseEntity.badRequest()
                    .body("Doctor profile already exists");
        }

        doctor.setId(null);
        doctor.setUser(user);
        doctor.setCreatedAt(null);

        return ResponseEntity.ok(doctorService.save(doctor));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'SPECIALIST', 'VHO', 'ADMIN')")
    public ResponseEntity<List<Doctor>> getAvailableDoctors() {
        return ResponseEntity.ok(doctorService.findAvailableDoctors());
    }

    @GetMapping("/specialization/{specialization}")
    @PreAuthorize("hasAnyRole('PATIENT', 'DOCTOR', 'SPECIALIST', 'VHO', 'ADMIN')")
    public ResponseEntity<List<Doctor>> getBySpecialization(
            @PathVariable String specialization) {
        return ResponseEntity.ok(
                doctorService.findAvailableBySpecialization(specialization));
    }

    @GetMapping("/profile")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> getOwnProfile(Authentication authentication) {
        return doctorService.findByUsername(authentication.getName())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/profile")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> updateOwnProfile(
            @RequestBody Doctor updatedDoctor,
            Authentication authentication) {

        return doctorService.findByUsername(authentication.getName())
                .map(doctor -> {
                    doctor.setSpecialization(updatedDoctor.getSpecialization());
                    doctor.setQualification(updatedDoctor.getQualification());
                    doctor.setExperienceYears(updatedDoctor.getExperienceYears());
                    doctor.setHospitalName(updatedDoctor.getHospitalName());
                    doctor.setConsultationAddress(
                            updatedDoctor.getConsultationAddress());
                    doctor.setPhone(updatedDoctor.getPhone());
                    doctor.setAvailable(updatedDoctor.getAvailable());

                    return ResponseEntity.ok(doctorService.save(doctor));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/dashboard")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> getDashboard(Authentication authentication) {
        return ResponseEntity.ok(
                appointmentService.getDoctorDashboard(authentication.getName()));
    }

    @GetMapping("/patients/{username}/medical-history")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> getPatientMedicalHistory(
            @PathVariable String username,
            Authentication authentication) {

        if (patientService.findByUsername(username).isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        if (!appointmentService.canAccessPatientRecords(
                authentication.getName(), username)) {
            return ResponseEntity.status(403)
                    .body("No active appointment with this patient");
        }

        return ResponseEntity.ok(
                medicalHistoryService.findByUsername(username));
    }

    @GetMapping("/patients/{username}/screenings")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> getPatientScreenings(
            @PathVariable String username,
            Authentication authentication) {

        if (patientService.findByUsername(username).isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        if (!appointmentService.canAccessPatientRecords(
                authentication.getName(), username)) {
            return ResponseEntity.status(403)
                    .body("No active appointment with this patient");
        }

        return ResponseEntity.ok(
                healthScreeningService.getScreeningHistory(username));
    }

    @GetMapping("/patients/{username}/medical-reports")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> getPatientMedicalReports(
            @PathVariable String username,
            Authentication authentication) {

        if (patientService.findByUsername(username).isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        if (!appointmentService.canAccessPatientRecords(
                authentication.getName(), username)) {
            return ResponseEntity.status(403)
                    .body("No active appointment with this patient");
        }

        return ResponseEntity.ok(
                medicalReportService.findByUsername(username));
    }

    @GetMapping("/patients/{username}/prescriptions")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<?> getPatientPrescriptions(
            @PathVariable String username,
            Authentication authentication) {

        if (patientService.findByUsername(username).isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        if (!appointmentService.canAccessPatientRecords(
                authentication.getName(), username)) {
            return ResponseEntity.status(403)
                    .body("No active appointment with this patient");
        }

        return ResponseEntity.ok(
                prescriptionService.getPatientPrescriptions(username));
    }
}
