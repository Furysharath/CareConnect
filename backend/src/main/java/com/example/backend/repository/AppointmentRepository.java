
package com.example.backend.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import com.example.backend.entity.Appointment;
import com.example.backend.enums.AppointmentStatus;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    List<Appointment> findByPatientUserUsernameOrderByAppointmentDateTimeDesc(
            String username);

    List<Appointment> findByDoctorUserUsernameOrderByAppointmentDateTimeAsc(
            String username);

    List<Appointment> findAllByOrderByAppointmentDateTimeDesc();

    List<Appointment> findByDoctorUserUsernameAndAppointmentDateTimeGreaterThanEqualAndAppointmentDateTimeLessThanOrderByAppointmentDateTimeAsc(
            String username,
            LocalDateTime start,
            LocalDateTime end);

    long countByDoctorUserUsername(String username);

    long countByDoctorUserUsernameAndStatus(
            String username, AppointmentStatus status);

    boolean existsByDoctorUserUsernameAndPatientUserUsernameAndStatusNot(
            String doctorUsername,
            String patientUsername,
            AppointmentStatus status);

    boolean existsByDoctorIdAndAppointmentDateTimeAndStatusNot(
            Long doctorId,
            LocalDateTime appointmentDateTime,
            AppointmentStatus status);

    long countByStatus(AppointmentStatus status);
}
