package com.example.backend.dto;

import java.time.LocalDateTime;
import com.example.backend.entity.BlockchainBlock;

public record BlockchainBlockResponse(
        Long blockNumber,
        LocalDateTime createdAt,
        String eventType,
        Long reportId,
        String reportHash,
        String previousHash,
        String blockHash) {
    public static BlockchainBlockResponse from(BlockchainBlock block) {
        return new BlockchainBlockResponse(
                block.getBlockNumber(), block.getCreatedAt(), block.getEventType(),
                block.getReportId(), block.getReportHash(), block.getPreviousHash(),
                block.getBlockHash());
    }
}
