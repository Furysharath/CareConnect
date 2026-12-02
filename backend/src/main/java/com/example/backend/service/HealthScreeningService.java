
package com.example.backend.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.dto.HealthScreeningRequest;
import com.example.backend.dto.HealthScreeningResponse;
import com.example.backend.entity.HealthScreening;
import com.example.backend.entity.Patient;
import com.example.backend.repository.HealthScreeningRepository;

@Service
public class HealthScreeningService {

    private final HealthScreeningRepository screeningRepository;
    private final PatientService patientService;
    private final GeminiAIService geminiAIService;

    public HealthScreeningService(
            HealthScreeningRepository screeningRepository,
            PatientService patientService,
            GeminiAIService geminiAIService) {
        this.screeningRepository = screeningRepository;
        this.patientService = patientService;
        this.geminiAIService = geminiAIService;
    }

    @Transactional
    public Map<String, Object> screen(
            String username, HealthScreeningRequest request) {

        List<String> flags = new ArrayList<>();

        Integer age = request.getAge();
        Integer systolic = request.getSystolicBloodPressure();
        Integer diastolic = request.getDiastolicBloodPressure();
        Double glucose = request.getBloodGlucose();
        String type = request.getGlucoseMeasurementType();
        String symptoms = request.getSymptoms();

        if (age != null && age < 0) {
            throw new IllegalArgumentException("Age cannot be negative.");
        }

        if (age != null && age >= 40) {
            flags.add("Age 40 or above: routine health screening may be appropriate.");
        }

        if (systolic != null && diastolic != null) {
            if (systolic <= 0 || diastolic <= 0) {
                throw new IllegalArgumentException(
                        "Blood pressure readings must be positive.");
            }

            if (systolic >= 180 || diastolic >= 120) {
                flags.add("Very high blood pressure reading: seek urgent medical assessment, especially if repeated.");
            } else if (systolic >= 140 || diastolic >= 90) {
                flags.add("High blood pressure reading: arrange clinical assessment.");
            } else if (systolic >= 130 || diastolic >= 80) {
                flags.add("Blood pressure is above the optimal range: consider follow-up with a healthcare professional.");
            }
        } else if (systolic != null || diastolic != null) {
            flags.add("Both systolic and diastolic blood pressure readings are needed for assessment.");
        }

        if (glucose != null) {
            if (glucose <= 0) {
                throw new IllegalArgumentException(
                        "Blood glucose must be positive.");
            }

            if (type == null || type.trim().isEmpty()) {
                flags.add("Provide glucoseMeasurementType as FASTING or RANDOM to interpret the glucose reading.");
            } else {
                String glucoseType = type.trim().toUpperCase(Locale.ROOT);

                if (glucoseType.equals("FASTING")) {
                    if (glucose >= 126) {
                        flags.add("Fasting glucose at or above 126 mg/dL: diabetes evaluation by a healthcare professional is recommended.");
                    } else if (glucose >= 100) {
                        flags.add("Fasting glucose is above the usual normal range: follow-up may be appropriate.");
                    }
                } else if (glucoseType.equals("RANDOM")) {
                    if (glucose >= 200) {
                        flags.add("Random glucose at or above 200 mg/dL may require prompt clinical evaluation, especially with symptoms.");
                    }
                } else {
                    throw new IllegalArgumentException(
                            "glucoseMeasurementType must be FASTING or RANDOM.");
                }

                if (glucose > 600) {
                    flags.add("Extremely high glucose reading: seek emergency medical care.");
                }
            }
        }

        if (symptoms != null && !symptoms.trim().isEmpty()) {
            String value = symptoms.toLowerCase(Locale.ROOT);

            if (value.contains("chest pain")
                    || value.contains("difficulty breathing")
                    || value.contains("shortness of breath")
                    || value.contains("unconscious")
                    || value.contains("fainting")
                    || value.contains("sudden weakness")
                    || value.contains("confusion")) {
                flags.add("Potential emergency symptoms reported: seek immediate medical attention.");
            } else {
                flags.add("Symptoms reported: clinical evaluation may be needed.");
            }
        }

        var patientOptional = patientService.findByUsername(username);

        if (patientOptional.isEmpty()) {
            throw new IllegalArgumentException("Patient not found.");
        }

        Patient patient = patientOptional.get();

        HealthScreening screening = new HealthScreening();
        screening.setPatient(patient);
        screening.setAge(age);
        screening.setSystolicBloodPressure(systolic);
        screening.setDiastolicBloodPressure(diastolic);
        screening.setBloodGlucose(glucose);
        screening.setGlucoseMeasurementType(
                type == null ? null : type.trim().toUpperCase(Locale.ROOT));
        screening.setSymptoms(symptoms);
        screening.setRiskFlags(String.join("\n", flags));
        screening.setStatus(flags.isEmpty()
                ? "No screening flags identified from the supplied information"
                : "Follow-up may be needed");

        boolean emergency = flags.stream().anyMatch(flag ->
                flag.contains("Potential emergency symptoms")
                || flag.contains("Very high blood pressure")
                || flag.contains("Extremely high glucose"));

        String aiRecommendation;
        String aiStatus;
        if (emergency) {
            aiRecommendation = "The screening rules identified a possible emergency. "
                    + "Seek immediate medical attention. The AI recommendation was "
                    + "skipped so the emergency warning takes priority.";
            aiStatus = "EMERGENCY_RULE_PRIORITY";
        } else {
            try {
                aiRecommendation = geminiAIService.analyzeHealthScreening(
                        age, systolic, diastolic, glucose,
                        screening.getGlucoseMeasurementType(), symptoms);
                aiStatus = "GENERATED";
            } catch (Exception ex) {
                aiRecommendation = "AI recommendation is temporarily unavailable. "
                        + "Please review the screening risk flags and arrange "
                        + "clinical assessment as appropriate.";
                aiStatus = "UNAVAILABLE";
            }
        }

        screening.setAiRecommendation(aiRecommendation);
        screening.setAiStatus(aiStatus);
        screening = screeningRepository.save(screening);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("screeningId", screening.getId());
        result.put("username", username);
        result.put("age", age);
        result.put("systolicBloodPressure", systolic);
        result.put("diastolicBloodPressure", diastolic);
        result.put("bloodGlucose", glucose);
        result.put("glucoseMeasurementType",
                screening.getGlucoseMeasurementType());
        result.put("symptoms", symptoms);
        result.put("riskFlags", flags);
        result.put("status", screening.getStatus());
        result.put("aiRecommendation", screening.getAiRecommendation());
        result.put("aiStatus", screening.getAiStatus());
        result.put("screeningDate", screening.getScreeningDate());
        result.put("disclaimer",
                "Preliminary screening only, not a diagnosis. Readings require "
                + "appropriate measurement and clinical interpretation. "
                + "Seek emergency care for severe symptoms.");

        return result;
    }

    @Transactional(readOnly = true)
    public List<HealthScreeningResponse> getScreeningHistory(
            String username) {

        return screeningRepository
                .findByPatientUserUsernameOrderByScreeningDateDesc(username)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<HealthScreeningResponse> getAllScreenings() {
        return screeningRepository
                .findAllByOrderByScreeningDateDesc()
                .stream()
                .map(this::toResponse)
                .toList();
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

        String riskFlags = screening.getRiskFlags();
        response.setRiskFlags(
                riskFlags == null || riskFlags.isEmpty()
                        ? List.of()
                        : List.of(riskFlags.split("\n")));

        response.setStatus(screening.getStatus());
        response.setAiRecommendation(screening.getAiRecommendation());
        response.setAiStatus(screening.getAiStatus());
        response.setScreeningDate(screening.getScreeningDate());

        return response;
    }
}
