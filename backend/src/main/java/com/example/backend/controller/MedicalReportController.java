
package com.example.backend.controller;

import com.example.backend.entity.MedicalReport;
import com.example.backend.entity.Patient;
import com.example.backend.repository.PatientRepository;
import com.example.backend.service.MedicalReportService;
import com.example.backend.service.BlockchainService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/patient/reports")
@PreAuthorize("hasRole('PATIENT')")
public class MedicalReportController {

    private final MedicalReportService medicalReportService;
    private final BlockchainService blockchainService;
    private final PatientRepository patientRepository;
    private final Path uploadDirectory;

    public MedicalReportController(
            MedicalReportService medicalReportService,
            BlockchainService blockchainService,
            PatientRepository patientRepository,
            @Value("${app.upload-dir:uploads/medical-reports}") String uploadDirectory) {

        this.medicalReportService = medicalReportService;
        this.blockchainService = blockchainService;
        this.patientRepository = patientRepository;
        this.uploadDirectory = Paths.get(uploadDirectory)
                .toAbsolutePath().normalize();
    }

    @Transactional
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadReport(
            @RequestParam("file") MultipartFile file,
            @RequestParam("reportName") String reportName,
            @RequestParam("reportType") String reportType,
            Authentication authentication) {

        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body("Please select a file");
        }

        if (reportName == null || reportName.isBlank()) {
            return ResponseEntity.badRequest()
                    .body("Report name is required");
        }

        if (file.getSize() > 10 * 1024 * 1024) {
            return ResponseEntity.badRequest()
                    .body("Maximum file size is 10 MB");
        }

        String contentType = file.getContentType();

        if (contentType == null ||
                !(contentType.equals("application/pdf") ||
                        contentType.startsWith("image/"))) {
            return ResponseEntity.badRequest()
                    .body("Only PDF and image reports are allowed");
        }

        Patient patient = patientRepository
                .findByUserUsername(authentication.getName())
                .orElse(null);

        if (patient == null) {
            return ResponseEntity.notFound().build();
        }

        String storedFileName = UUID.randomUUID().toString();
        String originalFileName = Paths.get(
                file.getOriginalFilename() == null
                        ? "uploaded-file"
                        : file.getOriginalFilename())
                .getFileName().toString();

        try {
            Files.createDirectories(uploadDirectory);

            Path destination = uploadDirectory.resolve(storedFileName)
                    .normalize();

            if (!destination.startsWith(uploadDirectory)) {
                return ResponseEntity.badRequest().body("Invalid file path");
            }

            byte[] fileBytes = file.getBytes();
            String sha256Hash = BlockchainService.sha256(fileBytes);
            file.transferTo(destination);

            MedicalReport report = new MedicalReport();
            report.setPatient(patient);
            report.setReportName(reportName);
            report.setReportType(reportType);
            report.setFileName(storedFileName);
            report.setOriginalFileName(originalFileName);
            report.setContentType(contentType);
            report.setFileSize(file.getSize());
            report.setSha256Hash(sha256Hash);

            try {
                MedicalReport saved = medicalReportService.save(report);
                blockchainService.addReportBlock(saved.getId(), sha256Hash);
                saved.setPatient(null);
                return ResponseEntity.ok(saved);
            } catch (RuntimeException e) {
                Files.deleteIfExists(destination);
                throw e;
            }

        } catch (IOException e) {
            return ResponseEntity.internalServerError()
                    .body("Unable to store the report");
        }
    }

    @GetMapping
    public ResponseEntity<List<MedicalReport>> getReports(
            Authentication authentication) {

        List<MedicalReport> reports = medicalReportService.findByUsername(authentication.getName());

        reports.forEach(report -> report.setPatient(null));

        return ResponseEntity.ok(reports);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<?> downloadReport(
            @PathVariable Long id,
            Authentication authentication) {

        MedicalReport report = medicalReportService.findById(id)
                .orElse(null);

        if (report == null) {
            return ResponseEntity.notFound().build();
        }

        if (!report.getPatient().getUser().getUsername()
                .equals(authentication.getName())) {
            return ResponseEntity.status(403)
                    .body("Access denied");
        }

        Path filePath = uploadDirectory.resolve(report.getFileName())
                .normalize();

        if (!filePath.startsWith(uploadDirectory)) {
            return ResponseEntity.badRequest().body("Invalid file path");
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
                            "attachment; filename=\"" + downloadName + "\"")
                    .body(resource);

        } catch (IOException e) {
            return ResponseEntity.internalServerError()
                    .body("Unable to download the report");
        }
    }
}
