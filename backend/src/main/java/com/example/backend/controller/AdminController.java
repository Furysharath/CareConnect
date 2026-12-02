package com.example.backend.controller;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.example.backend.entity.User;
import com.example.backend.enums.Role;
import com.example.backend.repository.UserRepository;
import com.example.backend.service.UserService;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserService userService;
    private final UserRepository userRepository;

    public AdminController(UserService userService, UserRepository userRepository) {
        this.userService = userService;
        this.userRepository = userRepository;
    }

    @PostMapping("/doctors")
    public ResponseEntity<?> createDoctor(@RequestBody User user) {
        return createAccount(user, Role.DOCTOR);
    }

    @PostMapping("/vhos")
    public ResponseEntity<?> createVho(@RequestBody User user) {
        return createAccount(user, Role.VHO);
    }

    @GetMapping("/dashboard")
    public ResponseEntity<?> dashboard() {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("totalUsers", userRepository.count());
        data.put("activeUsers", userRepository.countByEnabled(true));
        data.put("inactiveUsers", userRepository.countByEnabled(false));
        data.put("admins", userRepository.countByRole(Role.ADMIN));
        data.put("doctors", userRepository.countByRole(Role.DOCTOR));
        data.put("vhos", userRepository.countByRole(Role.VHO));
        data.put("specialists", userRepository.countByRole(Role.SPECIALIST));
        data.put("patients", userRepository.countByRole(Role.PATIENT));
        return ResponseEntity.ok(data);
    }

    @GetMapping("/users")
    public ResponseEntity<?> getAllUsers() {
        return ResponseEntity.ok(userService.findAllUsers().stream()
                .map(this::toResponse).toList());
    }

    @GetMapping("/users/{id}")
    public ResponseEntity<?> getUser(@PathVariable Long id) {
        return userService.findUserById(id)
                .map(user -> ResponseEntity.ok(toResponse(user)))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/users/role/{role}")
    public ResponseEntity<?> getUsersByRole(@PathVariable Role role) {
        return ResponseEntity.ok(userService.findUsersByRole(role).stream()
                .map(this::toResponse).toList());
    }

    @PutMapping("/users/{id}")
    public ResponseEntity<?> updateUser(
            @PathVariable Long id, @RequestBody Map<String, String> request) {
        try {
            String fullName = request.get("fullName");
            String email = request.get("email");
            String roleValue = request.get("role");

            if (fullName == null || fullName.isBlank()
                    || email == null || email.isBlank()
                    || roleValue == null || roleValue.isBlank()) {
                return ResponseEntity.badRequest().body("Full name, email and role are required");
            }

            Role role = Role.valueOf(roleValue.toUpperCase());
            User user = userService.updateUser(id, fullName, email, role);
            return ResponseEntity.ok(toResponse(user));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<?> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> request,
            Authentication authentication) {

        Boolean enabled = request.get("enabled");

        if (enabled == null) {
            return ResponseEntity.badRequest().body("Enabled status is required");
        }

        User user = userService.findUserById(id).orElse(null);

        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        if (!enabled && user.getUsername().equals(authentication.getName())) {
            return ResponseEntity.badRequest().body("You cannot deactivate your own account");
        }

        if (!enabled && user.getRole() == Role.ADMIN
                && userRepository.countByRole(Role.ADMIN) == 1) {
            return ResponseEntity.badRequest().body("Cannot deactivate the last admin");
        }

        return ResponseEntity.ok(toResponse(userService.updateUserStatus(id, enabled)));
    }

    @PutMapping("/users/{id}/password")
    public ResponseEntity<?> resetPassword(
            @PathVariable Long id, @RequestBody Map<String, String> request) {

        String password = request.get("password");

        if (password == null || password.length() < 8) {
            return ResponseEntity.badRequest().body("Password must contain at least 8 characters");
        }

        try {
            userService.resetPassword(id, password);
            return ResponseEntity.ok("Password updated successfully");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }
    }

    private ResponseEntity<?> createAccount(User user, Role role) {

        if (user.getUsername() == null || user.getUsername().isBlank()
                || user.getPassword() == null || user.getPassword().isBlank()
                || user.getFullName() == null || user.getFullName().isBlank()
                || user.getEmail() == null || user.getEmail().isBlank()) {
            return ResponseEntity.badRequest()
                    .body("Username, password, full name and email are required");
        }

        if (user.getPassword().length() < 8) {
            return ResponseEntity.badRequest().body("Password must contain at least 8 characters");
        }

        if (userService.usernameExists(user.getUsername())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Username already exists");
        }

        if (userService.emailExists(user.getEmail())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Email already exists");
        }

        user.setRole(role);
        User savedUser = userService.saveUser(user);
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(savedUser));
    }

    private Map<String, Object> toResponse(User user) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("id", user.getId());
        data.put("username", user.getUsername());
        data.put("fullName", user.getFullName());
        data.put("email", user.getEmail());
        data.put("role", user.getRole());
        data.put("enabled", user.isEnabled());
        return data;
    }
}