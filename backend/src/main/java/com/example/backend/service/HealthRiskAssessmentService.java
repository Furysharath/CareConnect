
package com.example.backend.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.example.backend.entity.MedicalHistory;

@Service
public class HealthRiskAssessmentService {

    private final MedicalHistoryService medicalHistoryService;

    public HealthRiskAssessmentService(
            MedicalHistoryService medicalHistoryService) {
        this.medicalHistoryService = medicalHistoryService;
    }

    public Map<String, Object> assess(String username) {
        List<MedicalHistory> history =
                medicalHistoryService.findByUsername(username);

        List<String> indicators = new ArrayList<>();

        for (MedicalHistory record : history) {
            String condition = record.getConditionName();

            if (condition == null) {
                continue;
            }

            String value = condition.toLowerCase(Locale.ROOT);

            if (value.contains("diabetes")) {
                indicators.add("Recorded diabetes: follow-up may be needed.");
            } else if (value.contains("hypertension")
                    || value.contains("high blood pressure")) {
                indicators.add("Recorded high blood pressure: monitoring may be needed.");
            } else if (value.contains("heart")
                    || value.contains("cardiac")) {
                indicators.add("Recorded heart condition: clinical follow-up may be needed.");
            } else if (value.contains("asthma")
                    || value.contains("copd")) {
                indicators.add("Recorded respiratory condition: clinical follow-up may be needed.");
            } else if (value.contains("kidney")
                    || value.contains("renal")) {
                indicators.add("Recorded kidney condition: clinical follow-up may be needed.");
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("username", username);
        result.put("recordsReviewed", history.size());
        result.put("riskIndicators", indicators);
        result.put("status", indicators.isEmpty()
                ? "No matching indicators found in recorded history"
                : "Follow-up recommended");
        result.put("disclaimer",
                "This is a preliminary history-based screening aid, not a diagnosis. "
                + "A qualified healthcare professional must assess the patient.");

        return result;
    }
}
