package com.example.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class GeminiAIService {

    @Value("${gemini.api.key}")
    private String apiKey;

    private final RestClient restClient = RestClient.create();

    public String analyzeHealthScreening(
            Integer age,
            Integer systolic,
            Integer diastolic,
            Double glucose,
            String glucoseType,
            String symptoms) {

        String prompt = """
                You are a healthcare screening assistant. Provide preliminary screening support only.
                Do not diagnose, prescribe medication, or replace a healthcare professional.

                Patient information:
                Age: %s
                Systolic BP: %s mmHg
                Diastolic BP: %s mmHg
                Blood glucose: %s mg/dL
                Glucose type: %s
                Symptoms: %s

                Return the response in plain text using exactly this structure.
                Do not use Markdown, asterisks, bold text, or Markdown bullet symbols.
                Use simple numbered headings and hyphen bullets.
                For urgency, output exactly one of these values on its own line:
                Routine, Prompt, Emergency.

                1. Recommended Medical Specialty
                [specialty]

                2. Reason for Recommendation
                [brief reason]

                3. Urgency
                [Routine, Prompt, or Emergency]

                4. Recommended Next Steps
                - [step]
                - [step]

                5. Emergency Warning Signs
                - [warning signs and when to seek emergency care]

                If information is insufficient, state that clearly.
                """.formatted(
                age, systolic, diastolic, glucose, glucoseType, symptoms);

        Map<String, Object> request = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", prompt)))));

        Map response = restClient.post()
                .uri("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(Map.class);

        Map candidate = (Map) ((List) response.get("candidates")).get(0);
        Map content = (Map) candidate.get("content");
        List parts = (List) content.get("parts");
        String text = (String) ((Map) parts.get(0)).get("text");

        return formatResponse(text);
    }

    private String formatResponse(String text) {
        if (text == null) return "AI recommendation is unavailable.";

        return text.replace("**", "")
                .replaceAll("(?m)^\\s*\\*\\s+", "- ")
                .replaceAll("(?i)\\bROUTINE\\b", "Routine")
                .replaceAll("(?i)\\bPROMPT\\b", "Prompt")
                .replaceAll("(?i)\\bEMERGENCY\\b", "Emergency")
                .trim();
    }
}
