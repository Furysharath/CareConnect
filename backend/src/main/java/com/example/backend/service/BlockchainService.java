package com.example.backend.service;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.List;

import jakarta.annotation.PostConstruct;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;

import com.example.backend.dto.BlockchainBlockResponse;
import com.example.backend.entity.BlockchainBlock;
import com.example.backend.repository.BlockchainBlockRepository;
import com.example.backend.repository.MedicalReportRepository;
import com.example.backend.entity.MedicalReport;

@Service
public class BlockchainService {

    private static final String GENESIS_PREVIOUS_HASH = "0".repeat(64);

    private final BlockchainBlockRepository repository;
    private final MedicalReportRepository medicalReportRepository;
    private final Path uploadDirectory;

    public BlockchainService(
            BlockchainBlockRepository repository,
            MedicalReportRepository medicalReportRepository,
            @Value("${app.upload-dir:uploads/medical-reports}") String uploadDirectory) {

        this.repository = repository;
        this.medicalReportRepository = medicalReportRepository;
        this.uploadDirectory = Paths.get(uploadDirectory).toAbsolutePath().normalize();
    }

    @PostConstruct
    public void initializeLedger() {
        if (repository.findTopByOrderByBlockNumberDesc().isEmpty()) {
            createGenesisBlock();
        }
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void backfillExistingReports() {
        for (MedicalReport report : medicalReportRepository.findAllByOrderByUploadedAtAsc()) {

            if (report.getId() == null ||
                    repository.existsByReportId(report.getId())) {
                continue;
            }

            Path file = uploadDirectory.resolve(report.getFileName()).normalize();

            if (!file.startsWith(uploadDirectory) ||
                    !Files.isRegularFile(file)) {
                continue;
            }

            try {
                String actualHash = sha256(Files.readAllBytes(file));

                if (report.getSha256Hash() == null ||
                        report.getSha256Hash().isBlank()) {
                    report.setSha256Hash(actualHash);
                    medicalReportRepository.save(report);
                }

                addReportBlock(report.getId(), report.getSha256Hash());

            } catch (java.io.IOException ignored) {
                // Missing or unreadable legacy files are skipped.
            }
        }
    }

    @Transactional
    public synchronized void addReportBlock(Long reportId, String reportHash) {

        if (repository.findTopByOrderByBlockNumberDesc().isEmpty()) {
            createGenesisBlock();
        }

        BlockchainBlock previous =
                repository.findTopByOrderByBlockNumberDesc().orElseThrow();

        long number = previous.getBlockNumber() + 1L;
        String previousHash = previous.getBlockHash();

        LocalDateTime timestamp = LocalDateTime.now().withNano(0);

        String event = "MEDICAL_REPORT_UPLOADED";

        String hash = calculateHash(
                number,
                timestamp,
                event,
                reportId,
                reportHash,
                previousHash
        );

        BlockchainBlock block = new BlockchainBlock();

        block.setBlockNumber(number);
        block.setCreatedAt(timestamp);
        block.setEventType(event);
        block.setReportId(reportId);
        block.setReportHash(reportHash);
        block.setPreviousHash(previousHash);
        block.setBlockHash(hash);

        repository.save(block);
    }

    private void createGenesisBlock() {

        LocalDateTime timestamp = LocalDateTime.now().withNano(0);

        String genesisHash = calculateHash(
                0L,
                timestamp,
                "GENESIS",
                null,
                GENESIS_PREVIOUS_HASH,
                GENESIS_PREVIOUS_HASH
        );

        BlockchainBlock genesis = new BlockchainBlock();

        genesis.setBlockNumber(0L);
        genesis.setCreatedAt(timestamp);
        genesis.setEventType("GENESIS");
        genesis.setReportId(null);
        genesis.setReportHash(GENESIS_PREVIOUS_HASH);
        genesis.setPreviousHash(GENESIS_PREVIOUS_HASH);
        genesis.setBlockHash(genesisHash);

        repository.save(genesis);
    }

    @Transactional(readOnly = true)
    public List<BlockchainBlockResponse> getLedger() {
        return repository.findAllByOrderByBlockNumberAsc()
                .stream()
                .map(BlockchainBlockResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public Verification verifyChain() {

        List<BlockchainBlock> blocks =
                repository.findAllByOrderByBlockNumberAsc();

        if (blocks.isEmpty()) {
            return new Verification(false, "Ledger is empty", 0);
        }

        String expectedPrevious = GENESIS_PREVIOUS_HASH;

        for (int i = 0; i < blocks.size(); i++) {

            BlockchainBlock block = blocks.get(i);

            if (block.getBlockNumber() != i) {
                return new Verification(
                        false,
                        "Block sequence is broken at block " + i,
                        i
                );
            }

            if (!expectedPrevious.equals(block.getPreviousHash())) {
                return new Verification(
                        false,
                        "Previous hash mismatch at block " + i,
                        i
                );
            }

            String calculated = calculateHash(
                    block.getBlockNumber(),
                    block.getCreatedAt(),
                    block.getEventType(),
                    block.getReportId(),
                    block.getReportHash(),
                    block.getPreviousHash()
            );

            if (!calculated.equals(block.getBlockHash())) {
                return new Verification(
                        false,
                        "Block hash mismatch at block " + i,
                        i
                );
            }

            expectedPrevious = block.getBlockHash();
        }

        return new Verification(
                true,
                "Blockchain is valid",
                blocks.size()
        );
    }

    public static String sha256(byte[] data) {
        try {
            return toHex(
                    MessageDigest.getInstance("SHA-256").digest(data)
            );
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(
                    "SHA-256 is unavailable",
                    e
            );
        }
    }

    private String calculateHash(
            Long number,
            LocalDateTime timestamp,
            String event,
            Long reportId,
            String reportHash,
            String previousHash) {

        String content = number + "|" +
                timestamp + "|" +
                event + "|" +
                reportId + "|" +
                reportHash + "|" +
                previousHash;

        return sha256(content.getBytes(StandardCharsets.UTF_8));
    }

    private static String toHex(byte[] bytes) {

        StringBuilder result = new StringBuilder(bytes.length * 2);

        for (byte value : bytes) {
            result.append(String.format("%02x", value));
        }

        return result.toString();
    }

    public record Verification(
            boolean valid,
            String message,
            long blocksChecked) {
    }
}