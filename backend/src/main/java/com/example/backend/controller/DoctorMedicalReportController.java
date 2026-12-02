
package com.example.backend.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.example.backend.entity.MedicalReport;
import com.example.backend.service.AppointmentService;
import com.example.backend.service.MedicalReportService;

@RestController
@RequestMapping("/api/doctors/patients/{username}/medical-reports")
@PreAuthorize("hasRole('DOCTOR')")
public class DoctorMedicalReportController {

    private final MedicalReportService medicalReportService;
    private final AppointmentService appointmentService;
    private final Path uploadDirectory;

    public DoctorMedicalReportController(
            MedicalReportService medicalReportService,
            AppointmentService appointmentService,
            @Value("${app.upload-dir:uploads/medical-reports}") String uploadDirectory) {

        this.medicalReportService = medicalReportService;
        this.appointmentService = appointmentService;
        this.uploadDirectory = Paths.get(uploadDirectory)
                .toAbsolutePath().normalize();
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<?> downloadReport(
            @PathVariable String username,
            @PathVariable Long id,
            Authentication authentication) {

        if (!appointmentService.canAccessPatientRecords(
                authentication.getName(), username)) {
            return ResponseEntity.status(403)
                    .body("No active appointment with this patient");
        }

        MedicalReport report = medicalReportService.findById(id)
                .orElse(null);

        if (report == null) {
            return ResponseEntity.notFound().build();
        }

        if (report.getPatient() == null ||
                report.getPatient().getUser() == null ||
                !report.getPatient().getUser().getUsername().equals(username)) {
            return ResponseEntity.status(403)
                    .body("Access denied");
        }

        Path filePath = uploadDirectory.resolve(report.getFileName())
                .normalize();

        if (!filePath.startsWith(uploadDirectory)) {
            return ResponseEntity.badRequest()
                    .body("Invalid file path");
        }

        try {
            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                return ResponseEntity.notFound().build();
            }

            MediaType mediaType;

            try {
                mediaType = MediaType.parseMediaType(report.getContentType());
            } catch (Exception e) {
                mediaType = MediaType.APPLICATION_OCTET_STREAM;
            }

            String downloadName = report.getOriginalFileName() == null
                    ? "medical-report-" + report.getId()
                    : report.getOriginalFileName();

            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            ContentDisposition.attachment()
                                    .filename(downloadName)
                                    .build()
                                    .toString())
                    .body(resource);

        } catch (IOException e) {
            return ResponseEntity.internalServerError()
                    .body("Unable to download the report");
        }
    }
}
