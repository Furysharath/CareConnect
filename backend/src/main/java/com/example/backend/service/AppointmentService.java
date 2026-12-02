
package com.example.backend.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.entity.Appointment;
import com.example.backend.entity.Doctor;
import com.example.backend.entity.Patient;
import com.example.backend.enums.AppointmentStatus;
import com.example.backend.repository.AppointmentRepository;
import com.example.backend.repository.DoctorRepository;
import com.example.backend.repository.PatientRepository;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository) {
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
    }

    @Transactional
    public Appointment bookAppointment(
            String username,
            Long doctorId,
            LocalDateTime appointmentDateTime,
            String reason) {

        Patient patient = patientRepository
                .findByUserUsername(username)
                .orElseThrow(() ->
                        new IllegalArgumentException("Patient profile not found"));

        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Doctor not found"));

        if (!Boolean.TRUE.equals(doctor.getAvailable())) {
            throw new IllegalArgumentException("Doctor is unavailable");
        }

        if (appointmentDateTime == null ||
                !appointmentDateTime.isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Appointment must be in the future");
        }

        if (appointmentRepository
                .existsByDoctorIdAndAppointmentDateTimeAndStatusNot(
                        doctorId, appointmentDateTime,
                        AppointmentStatus.CANCELLED)) {
            throw new IllegalArgumentException(
                    "Doctor already has an appointment at this time");
        }

        Appointment appointment = new Appointment();
        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setAppointmentDateTime(appointmentDateTime);
        appointment.setReason(reason);
        appointment.setStatus(AppointmentStatus.BOOKED);

        return appointmentRepository.save(appointment);
    }

    public List<Appointment> findPatientAppointments(String username) {
        return appointmentRepository
                .findByPatientUserUsernameOrderByAppointmentDateTimeDesc(
                        username);
    }

    public List<Appointment> findDoctorAppointments(String username) {
        return appointmentRepository
                .findByDoctorUserUsernameOrderByAppointmentDateTimeAsc(
                        username);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> findAllAppointments() {
        return appointmentRepository.findAllByOrderByAppointmentDateTimeDesc()
                .stream()
                .map(this::toAppointmentMap)
                .toList();
    }

    @Transactional(readOnly = true)
    public boolean canAccessPatientRecords(
            String doctorUsername, String patientUsername) {
        return appointmentRepository
                .existsByDoctorUserUsernameAndPatientUserUsernameAndStatusNot(
                        doctorUsername,
                        patientUsername,
                        AppointmentStatus.CANCELLED);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDoctorDashboard(String username) {
        Map<String, Object> dashboard = new LinkedHashMap<>();

        dashboard.put("totalAppointments",
                appointmentRepository.countByDoctorUserUsername(username));
        dashboard.put("bookedAppointments",
                appointmentRepository.countByDoctorUserUsernameAndStatus(
                        username, AppointmentStatus.BOOKED));
        dashboard.put("confirmedAppointments",
                appointmentRepository.countByDoctorUserUsernameAndStatus(
                        username, AppointmentStatus.CONFIRMED));
        dashboard.put("completedAppointments",
                appointmentRepository.countByDoctorUserUsernameAndStatus(
                        username, AppointmentStatus.COMPLETED));
        dashboard.put("cancelledAppointments",
                appointmentRepository.countByDoctorUserUsernameAndStatus(
                        username, AppointmentStatus.CANCELLED));

        LocalDate today = LocalDate.now();
        LocalDateTime start = today.atStartOfDay();
        LocalDateTime end = today.plusDays(1).atStartOfDay();

        List<Map<String, Object>> todayAppointments = appointmentRepository
                .findByDoctorUserUsernameAndAppointmentDateTimeGreaterThanEqualAndAppointmentDateTimeLessThanOrderByAppointmentDateTimeAsc(
                        username, start, end)
                .stream()
                .map(this::toAppointmentMap)
                .toList();

        dashboard.put("todayAppointments", todayAppointments);
        return dashboard;
    }

    private Map<String, Object> toAppointmentMap(Appointment appointment) {
        Map<String, Object> result = new LinkedHashMap<>();

        Patient patient = appointment.getPatient();
        Doctor doctor = appointment.getDoctor();

        result.put("appointmentId", appointment.getId());
        result.put("appointmentDateTime", appointment.getAppointmentDateTime());
        result.put("status", appointment.getStatus());
        result.put("reason", appointment.getReason());

        result.put("patientId", patient.getId());
        result.put("patientUsername", patient.getUser().getUsername());
        result.put("patientName", patient.getUser().getFullName());

        result.put("doctorId", doctor.getId());
        result.put("doctorUsername", doctor.getUser().getUsername());
        result.put("doctorName", doctor.getUser().getFullName());

        return result;
    }

    public Optional<Appointment> findById(Long id) {
        return appointmentRepository.findById(id);
    }

    public Appointment save(Appointment appointment) {
        return appointmentRepository.save(appointment);
    }
}
