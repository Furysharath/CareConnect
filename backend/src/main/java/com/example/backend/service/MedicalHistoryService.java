
package com.example.backend.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.example.backend.entity.MedicalHistory;
import com.example.backend.repository.MedicalHistoryRepository;

@Service
public class MedicalHistoryService {

    private final MedicalHistoryRepository medicalHistoryRepository;

    public MedicalHistoryService(
            MedicalHistoryRepository medicalHistoryRepository) {
        this.medicalHistoryRepository = medicalHistoryRepository;
    }

    public MedicalHistory save(MedicalHistory medicalHistory) {
        return medicalHistoryRepository.save(medicalHistory);
    }

    public List<MedicalHistory> findByUsername(String username) {
        return medicalHistoryRepository
                .findByPatientUserUsernameOrderByCreatedAtDesc(username);
    }

    public Optional<MedicalHistory> findById(Long id) {
        return medicalHistoryRepository.findById(id);
    }

    public void delete(MedicalHistory medicalHistory) {
        medicalHistoryRepository.delete(medicalHistory);
    }
}
