
package com.example.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.backend.entity.MedicalReport;

public interface MedicalReportRepository
        extends JpaRepository<MedicalReport, Long> {

    List<MedicalReport> findByPatientUserUsernameOrderByUploadedAtDesc(
            String username);

    List<MedicalReport> findAllByOrderByUploadedAtAsc();
}
