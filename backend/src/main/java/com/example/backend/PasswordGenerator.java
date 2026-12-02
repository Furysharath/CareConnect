package com.example.backend;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class PasswordGenerator {
    public static void main(String[] args) {
        BCryptPasswordEncoder e = new BCryptPasswordEncoder();
        System.out.println(e.encode("Admin@123"));
        System.out.println(e.encode("Vho@12345"));
        System.out.println(e.encode("Doctor@123"));
    }
}