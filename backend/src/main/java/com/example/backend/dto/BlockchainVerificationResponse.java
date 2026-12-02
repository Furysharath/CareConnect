package com.example.backend.dto;

public record BlockchainVerificationResponse(
        boolean valid,
        String message,
        long blocksChecked,
        Long reportId,
        String storedReportHash,
        String actualReportHash) {
}
