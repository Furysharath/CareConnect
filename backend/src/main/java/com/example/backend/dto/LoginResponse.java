package com.example.backend.dto;

import lombok.Getter;

@Getter
public class LoginResponse {

    private final String message;
    private final String username;
    private final String role;
    private final String token;

    public LoginResponse(String message, String username, String role, String token) {
        this.message = message;
        this.username = username;
        this.role = role;
        this.token = token;
    }
}
