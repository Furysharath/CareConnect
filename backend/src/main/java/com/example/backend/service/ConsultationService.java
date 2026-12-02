
package com.example.backend.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.entity.Appointment;
import com.example.backend.entity.Consultation;
import com.example.backend.enums.AppointmentStatus;
import com.example.backend.repository.AppointmentRepository;
import com.example.backend.repository.ConsultationRepository;

@Service
public class ConsultationService {

    private final ConsultationRepository consultationRepository;
    private final AppointmentRepository appointmentRepository;

    public ConsultationService(
            ConsultationRepository consultationRepository,
            AppointmentRepository appointmentRepository) {
        this.consultationRepository = consultationRepository;
        this.appointmentRepository = appointmentRepository;
    }

    @Transactional
    public Consultation createConsultation(
            String doctorUsername,
            Long appointmentId,
            String clinicalNotes,
            String diagnosis,
            String treatmentPlan,
            String recommendations) {

        validateRequired(clinicalNotes, "Clinical notes");
        validateRequired(diagnosis, "Diagnosis");
        validateLength(clinicalNotes, 3000, "Clinical notes");
        validateLength(diagnosis, 2000, "Diagnosis");
        validateLength(treatmentPlan, 2000, "Treatment plan");
        validateLength(recommendations, 2000, "Recommendations");

        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Appointment not found"));

        if (!appointment.getDoctor().getUser().getUsername()
                .equals(doctorUsername)) {
            throw new IllegalArgumentException(
                    "You are not authorized for this appointment");
        }

        if (appointment.getStatus() != AppointmentStatus.CONFIRMED) {
            throw new IllegalArgumentException(
                    "Only confirmed appointments can have consultation records");
        }

        if (consultationRepository.findByAppointmentId(appointmentId).isPresent()) {
            throw new IllegalArgumentException(
                    "Consultation record already exists");
        }

        Consultation consultation = new Consultation();
        consultation.setAppointment(appointment);
        consultation.setClinicalNotes(clinicalNotes.trim());
        consultation.setDiagnosis(diagnosis.trim());
        consultation.setTreatmentPlan(trimToNull(treatmentPlan));
        consultation.setRecommendations(trimToNull(recommendations));

        appointment.setStatus(AppointmentStatus.COMPLETED);
        appointmentRepository.save(appointment);

        return consultationRepository.save(consultation);
    }

    private void validateRequired(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(field + " is required");
        }
    }

    private void validateLength(String value, int max, String field) {
        if (value != null && value.length() > max) {
            throw new IllegalArgumentException(
                    field + " must not exceed " + max + " characters");
        }
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public List<Consultation> findPatientConsultations(String username) {
        return consultationRepository
                .findByAppointmentPatientUserUsernameOrderByCreatedAtDesc(username);
    }

    public List<Consultation> findDoctorConsultations(String username) {
        return consultationRepository
                .findByAppointmentDoctorUserUsernameOrderByCreatedAtDesc(username);
    }

    public Optional<Consultation> findByAppointmentId(Long appointmentId) {
        return consultationRepository.findByAppointmentId(appointmentId);
    }
}
