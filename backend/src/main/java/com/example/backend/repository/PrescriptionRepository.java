
package com.example.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.backend.entity.Prescription;

public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {

    List<Prescription> findByConsultationId(Long consultationId);

    List<Prescription> findByConsultationAppointmentPatientUserUsernameOrderByCreatedAtDesc(String username);

    List<Prescription> findByConsultationAppointmentDoctorUserUsernameOrderByCreatedAtDesc(String username);
}
