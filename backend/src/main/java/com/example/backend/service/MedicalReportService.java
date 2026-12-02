
package com.example.backend.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.example.backend.entity.MedicalReport;
import com.example.backend.repository.MedicalReportRepository;

@Service
public class MedicalReportService {

    private final MedicalReportRepository medicalReportRepository;

    public MedicalReportService(
            MedicalReportRepository medicalReportRepository) {
        this.medicalReportRepository = medicalReportRepository;
    }

    public MedicalReport save(MedicalReport report) {
        return medicalReportRepository.save(report);
    }

    public List<MedicalReport> findByUsername(String username) {
        return medicalReportRepository
                .findByPatientUserUsernameOrderByUploadedAtDesc(username);
    }

    public Optional<MedicalReport> findById(Long id) {
        return medicalReportRepository.findById(id);
    }
}
