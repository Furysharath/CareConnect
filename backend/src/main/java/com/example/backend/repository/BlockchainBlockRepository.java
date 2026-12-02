package com.example.backend.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.example.backend.entity.BlockchainBlock;

public interface BlockchainBlockRepository extends JpaRepository<BlockchainBlock, Long> {
    List<BlockchainBlock> findAllByOrderByBlockNumberAsc();
    Optional<BlockchainBlock> findTopByOrderByBlockNumberDesc();
    boolean existsByReportId(Long reportId);
}
