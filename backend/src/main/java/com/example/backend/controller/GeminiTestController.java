package com.example.backend.controller;

import com.example.backend.service.GeminiAIService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class GeminiTestController {

    private final GeminiAIService geminiAIService;

    public GeminiTestController(GeminiAIService geminiAIService) {
        this.geminiAIService = geminiAIService;
    }

    @GetMapping("/test")
    public Map<String, String> test() {
        String response = geminiAIService.analyzeHealthScreening(
                45, 150, 95, 180.0,
                "FASTING",
                "Frequent urination and increased thirst"
        );

        return Map.of("geminiResponse", response);
    }
}