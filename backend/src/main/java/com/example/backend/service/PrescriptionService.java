
package com.example.backend.service;

import com.example.backend.entity.Appointment;
import com.example.backend.entity.Consultation;
import com.example.backend.entity.Prescription;
import com.example.backend.repository.ConsultationRepository;
import com.example.backend.repository.PrescriptionRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PrescriptionService {

        private final PrescriptionRepository prescriptionRepository;
        private final ConsultationRepository consultationRepository;

        public PrescriptionService(
                        PrescriptionRepository prescriptionRepository,
                        ConsultationRepository consultationRepository) {
                this.prescriptionRepository = prescriptionRepository;
                this.consultationRepository = consultationRepository;
        }

        @Transactional
        public Prescription createPrescription(
                        Long consultationId, String username,
                        String medicationName, String dosage,
                        String frequency, Integer durationDays,
                        String instructions) {

                Consultation consultation = consultationRepository
                                .findById(consultationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Consultation not found"));

                String doctorUsername = consultation.getAppointment()
                                .getDoctor().getUser().getUsername();

                if (!doctorUsername.equals(username)) {
                        throw new AccessDeniedException(
                                        "You can prescribe medication only for your own consultations");
                }

                if (medicationName == null || medicationName.isBlank()) {
                        throw new IllegalArgumentException(
                                        "Medication name is required");
                }

                if (durationDays != null && durationDays <= 0) {
                        throw new IllegalArgumentException(
                                        "Duration must be greater than zero");
                }

                Prescription prescription = new Prescription();
                prescription.setConsultation(consultation);
                prescription.setMedicationName(medicationName.trim());
                prescription.setDosage(dosage);
                prescription.setFrequency(frequency);
                prescription.setDurationDays(durationDays);
                prescription.setInstructions(instructions);

                return prescriptionRepository.save(prescription);
        }

        @Transactional(readOnly = true)
        public List<Prescription> getPatientPrescriptions(String username) {
                return prescriptionRepository
                                .findByConsultationAppointmentPatientUserUsernameOrderByCreatedAtDesc(
                                                username);
        }

        @Transactional(readOnly = true)
        public List<Prescription> getDoctorPrescriptions(String username) {
                return prescriptionRepository
                                .findByConsultationAppointmentDoctorUserUsernameOrderByCreatedAtDesc(
                                                username);
        }

        @Transactional(readOnly = true)
        public List<Prescription> getConsultationPrescriptions(
                        Long consultationId, String username) {

                Consultation consultation = consultationRepository
                                .findById(consultationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Consultation not found"));

                Appointment appointment = consultation.getAppointment();

                boolean isDoctor = appointment.getDoctor().getUser()
                                .getUsername().equals(username);

                boolean isPatient = appointment.getPatient().getUser()
                                .getUsername().equals(username);

                if (!isDoctor && !isPatient) {
                        throw new AccessDeniedException(
                                        "You cannot access these prescriptions");
                }

                return prescriptionRepository.findByConsultationId(consultationId);
        }
}
