
package com.example.backend.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.dto.HealthScreeningResponse;
import com.example.backend.entity.HealthScreening;
import com.example.backend.enums.AppointmentStatus;
import com.example.backend.enums.Role;
import com.example.backend.repository.AppointmentRepository;
import com.example.backend.repository.HealthScreeningRepository;
import com.example.backend.repository.PatientRepository;
import com.example.backend.repository.UserRepository;

@Service
public class VHODashboardService {

    private final PatientRepository patientRepository;
    private final UserRepository userRepository;
    private final HealthScreeningRepository screeningRepository;
    private final AppointmentRepository appointmentRepository;

    public VHODashboardService(
            PatientRepository patientRepository,
            UserRepository userRepository,
            HealthScreeningRepository screeningRepository,
            AppointmentRepository appointmentRepository) {
        this.patientRepository = patientRepository;
        this.userRepository = userRepository;
        this.screeningRepository = screeningRepository;
        this.appointmentRepository = appointmentRepository;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDashboard() {
        Map<String, Object> dashboard = new LinkedHashMap<>();

        dashboard.put("totalPatients", patientRepository.count());
        dashboard.put("totalVhos", userRepository.countByRole(Role.VHO));
        dashboard.put("totalDoctors", userRepository.countByRole(Role.DOCTOR));
        dashboard.put("totalScreenings", screeningRepository.count());
        dashboard.put("screeningsRequiringFollowUp",
                screeningRepository.countByStatus("Follow-up may be needed"));

        dashboard.put("totalAppointments", appointmentRepository.count());
        dashboard.put("bookedAppointments",
                appointmentRepository.countByStatus(AppointmentStatus.BOOKED));
        dashboard.put("confirmedAppointments",
                appointmentRepository.countByStatus(AppointmentStatus.CONFIRMED));
        dashboard.put("completedAppointments",
                appointmentRepository.countByStatus(AppointmentStatus.COMPLETED));
        dashboard.put("cancelledAppointments",
                appointmentRepository.countByStatus(AppointmentStatus.CANCELLED));

        List<HealthScreeningResponse> recentScreenings =
                screeningRepository.findAll().stream()
                        .sorted((a, b) -> b.getScreeningDate()
                                .compareTo(a.getScreeningDate()))
                        .limit(5)
                        .map(this::toResponse)
                        .toList();

        dashboard.put("recentScreenings", recentScreenings);

        return dashboard;
    }

    private HealthScreeningResponse toResponse(HealthScreening screening) {
        HealthScreeningResponse response = new HealthScreeningResponse();

        response.setId(screening.getId());
        response.setUsername(
                screening.getPatient().getUser().getUsername());
        response.setAge(screening.getAge());
        response.setSystolicBloodPressure(
                screening.getSystolicBloodPressure());
        response.setDiastolicBloodPressure(
                screening.getDiastolicBloodPressure());
        response.setBloodGlucose(screening.getBloodGlucose());
        response.setGlucoseMeasurementType(
                screening.getGlucoseMeasurementType());
        response.setSymptoms(screening.getSymptoms());

        String flags = screening.getRiskFlags();
        response.setRiskFlags(flags == null || flags.isEmpty()
                ? List.of()
                : List.of(flags.split("\n")));

        response.setStatus(screening.getStatus());
        response.setScreeningDate(screening.getScreeningDate());

        return response;
    }
}
