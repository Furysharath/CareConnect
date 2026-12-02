package com.example.backend.controller;

import com.example.backend.entity.MedicalReport;
import com.example.backend.entity.Patient;
import com.example.backend.service.MedicalReportService;
import com.example.backend.service.PatientService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/vho/patients/{username}/reports")
@PreAuthorize("hasRole('VHO')")
public class VHOMedicalReportController {

    private static final long MAX_FILE_SIZE = 10L * 1024 * 1024;
    private static final Set<String> ALLOWED_TYPES = Set.of(
            "application/pdf", "image/jpeg", "image/png");

    private final MedicalReportService medicalReportService;
    private final PatientService patientService;
    private final Path uploadDirectory;

    public VHOMedicalReportController(
            MedicalReportService medicalReportService,
            PatientService patientService,
            @Value("${app.upload-dir:uploads/medical-reports}") String uploadDirectory) {
        this.medicalReportService = medicalReportService;
        this.patientService = patientService;
        this.uploadDirectory = Paths.get(uploadDirectory)
                .toAbsolutePath().normalize();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadReport(
            @PathVariable String username,
            @RequestParam("file") MultipartFile file,
            @RequestParam("reportName") String reportName,
            @RequestParam(value = "reportType", required = false) String reportType) {

        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body("Please select a file.");
        }
        if (reportName == null || reportName.isBlank()) {
            return ResponseEntity.badRequest().body("Report name is required.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            return ResponseEntity.badRequest().body("Maximum file size is 10 MB.");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType)) {
            return ResponseEntity.badRequest()
                    .body("Only PDF, JPG and PNG reports are allowed.");
        }

        Patient patient = patientService.findByUsername(username).orElse(null);
        if (patient == null) {
            return ResponseEntity.notFound().build();
        }

        String storedFileName = UUID.randomUUID().toString();
        String originalFileName = Paths.get(
                file.getOriginalFilename() == null
                        ? "uploaded-report"
                        : file.getOriginalFilename())
                .getFileName().toString();

        try {
            Files.createDirectories(uploadDirectory);
            Path destination = uploadDirectory.resolve(storedFileName)
                    .normalize();

            if (!destination.startsWith(uploadDirectory)) {
                return ResponseEntity.badRequest().body("Invalid file path.");
            }

            file.transferTo(destination);

            MedicalReport report = new MedicalReport();
            report.setPatient(patient);
            report.setReportName(reportName.trim());
            report.setReportType(reportType == null || reportType.isBlank()
                    ? (contentType.equals("application/pdf") ? "PDF" : "IMAGE")
                    : reportType);
            report.setFileName(storedFileName);
            report.setOriginalFileName(originalFileName);
            report.setContentType(contentType);
            report.setFileSize(file.getSize());

            try {
                MedicalReport saved = medicalReportService.save(report);
                saved.setPatient(null);
                return ResponseEntity.ok(saved);
            } catch (RuntimeException exception) {
                Files.deleteIfExists(destination);
                throw exception;
            }
        } catch (IOException exception) {
            return ResponseEntity.internalServerError()
                    .body("Unable to store the medical report.");
        }
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<?> downloadReport(
            @PathVariable String username,
            @PathVariable Long id) {

        MedicalReport report = medicalReportService.findById(id).orElse(null);
        if (report == null) {
            return ResponseEntity.notFound().build();
        }

        if (report.getPatient() == null
                || report.getPatient().getUser() == null
                || !username.equals(report.getPatient().getUser().getUsername())) {
            return ResponseEntity.status(403).body("Access denied.");
        }

        Path filePath = uploadDirectory.resolve(report.getFileName())
                .normalize();
        if (!filePath.startsWith(uploadDirectory)) {
            return ResponseEntity.badRequest().body("Invalid file path.");
        }

        try {
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                return ResponseEntity.notFound().build();
            }

            MediaType mediaType;
            try {
                mediaType = MediaType.parseMediaType(report.getContentType());
            } catch (Exception exception) {
                mediaType = MediaType.APPLICATION_OCTET_STREAM;
            }

            String downloadName = report.getOriginalFileName() == null
                    ? "medical-report-" + report.getId()
                    : report.getOriginalFileName();

            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            ContentDisposition.attachment()
                                    .filename(downloadName).build().toString())
                    .body(resource);
        } catch (IOException exception) {
            return ResponseEntity.internalServerError()
                    .body("Unable to download the medical report.");
        }
    }
}
