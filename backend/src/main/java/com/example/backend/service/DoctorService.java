
package com.example.backend.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.example.backend.entity.Doctor;
import com.example.backend.repository.DoctorRepository;

@Service
public class DoctorService {

    private final DoctorRepository doctorRepository;

    public DoctorService(DoctorRepository doctorRepository) {
        this.doctorRepository = doctorRepository;
    }

    public Doctor save(Doctor doctor) {
        return doctorRepository.save(doctor);
    }

    public Optional<Doctor> findByUsername(String username) {
        return doctorRepository.findByUserUsername(username);
    }

    public List<Doctor> findAvailableDoctors() {
        return doctorRepository.findByAvailableTrue();
    }

    public List<Doctor> findAvailableBySpecialization(
            String specialization) {
        return doctorRepository
                .findBySpecializationIgnoreCaseAndAvailableTrue(
                        specialization);
    }
}
