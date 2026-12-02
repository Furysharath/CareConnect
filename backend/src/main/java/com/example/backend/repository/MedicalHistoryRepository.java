
package com.example.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.backend.entity.MedicalHistory;

public interface MedicalHistoryRepository
        extends JpaRepository<MedicalHistory, Long> {

    List<MedicalHistory> findByPatientIdOrderByCreatedAtDesc(Long patientId);

    List<MedicalHistory> findByPatientUserUsernameOrderByCreatedAtDesc(
            String username);
}
