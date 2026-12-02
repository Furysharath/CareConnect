
package com.example.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.backend.entity.Consultation;

public interface ConsultationRepository
        extends JpaRepository<Consultation, Long> {

    Optional<Consultation> findByAppointmentId(Long appointmentId);

    List<Consultation> findByAppointmentPatientUserUsernameOrderByCreatedAtDesc(
            String username);

    List<Consultation> findByAppointmentDoctorUserUsernameOrderByCreatedAtDesc(
            String username);
}
