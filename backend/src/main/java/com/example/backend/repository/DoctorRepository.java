
package com.example.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.backend.entity.Doctor;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {

    Optional<Doctor> findByUserUsername(String username);

    List<Doctor> findBySpecializationIgnoreCaseAndAvailableTrue(
            String specialization);

    List<Doctor> findByAvailableTrue();
}
