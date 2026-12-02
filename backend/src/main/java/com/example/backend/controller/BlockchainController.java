package com.example.backend.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.dto.BlockchainBlockResponse;
import com.example.backend.dto.BlockchainVerificationResponse;
import com.example.backend.entity.BlockchainBlock;
import com.example.backend.entity.MedicalReport;
import com.example.backend.repository.BlockchainBlockRepository;
import com.example.backend.repository.MedicalReportRepository;
import com.example.backend.service.BlockchainService;

@RestController
@RequestMapping("/api/blockchain")
@PreAuthorize("hasRole('ADMIN')")
public class BlockchainController {
    private final BlockchainService blockchainService;
    private final BlockchainBlockRepository blockRepository;
    private final MedicalReportRepository reportRepository;
    private final Path uploadDirectory;

    public BlockchainController(BlockchainService blockchainService,
            BlockchainBlockRepository blockRepository,
            MedicalReportRepository reportRepository,
            @Value("${app.upload-dir:uploads/medical-reports}") String uploadDirectory) {
        this.blockchainService = blockchainService;
        this.blockRepository = blockRepository;
        this.reportRepository = reportRepository;
        this.uploadDirectory = Paths.get(uploadDirectory).toAbsolutePath().normalize();
    }

    @GetMapping("/ledger")
    public List<BlockchainBlockResponse> ledger() {
        return blockchainService.getLedger();
    }

    @GetMapping("/verify")
    public BlockchainVerificationResponse verify() {
        BlockchainService.Verification result = blockchainService.verifyChain();
        return new BlockchainVerificationResponse(result.valid(), result.message(),
                result.blocksChecked(), null, null, null);
    }

    @GetMapping("/reports/{reportId}/verify")
    public ResponseEntity<BlockchainVerificationResponse> verifyReport(@PathVariable Long reportId) {
        BlockchainService.Verification chain = blockchainService.verifyChain();
        if (!chain.valid()) {
            return ResponseEntity.ok(new BlockchainVerificationResponse(false,
                    chain.message(), chain.blocksChecked(), reportId, null, null));
        }
        MedicalReport report = reportRepository.findById(reportId).orElse(null);
        if (report == null || report.getSha256Hash() == null) {
            return ResponseEntity.notFound().build();
        }
        List<BlockchainBlock> linked = blockRepository.findAllByOrderByBlockNumberAsc().stream()
                .filter(block -> reportId.equals(block.getReportId())).toList();
        if (linked.isEmpty()) {
            return ResponseEntity.ok(new BlockchainVerificationResponse(false,
                    "No blockchain entry found for this report", chain.blocksChecked(),
                    reportId, report.getSha256Hash(), null));
        }
        try {
            Path file = uploadDirectory.resolve(report.getFileName()).normalize();
            if (!file.startsWith(uploadDirectory) || !Files.isRegularFile(file)) {
                return ResponseEntity.ok(new BlockchainVerificationResponse(false,
                        "Report file is missing", chain.blocksChecked(), reportId,
                        report.getSha256Hash(), null));
            }
            String actual = BlockchainService.sha256(Files.readAllBytes(file));
            boolean valid = report.getSha256Hash().equals(actual)
                    && linked.stream().anyMatch(block -> report.getSha256Hash().equals(block.getReportHash()));
            return ResponseEntity.ok(new BlockchainVerificationResponse(valid,
                    valid ? "Report integrity verified" : "Report file hash does not match the ledger",
                    chain.blocksChecked(), reportId, report.getSha256Hash(), actual));
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(new BlockchainVerificationResponse(
                    false, "Unable to read report file", chain.blocksChecked(), reportId,
                    report.getSha256Hash(), null));
        }
    }
}
