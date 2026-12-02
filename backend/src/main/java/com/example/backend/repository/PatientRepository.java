
package com.example.backend.repository;

import com.example.backend.entity.Patient;
import com.example.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long> {

    Optional<Patient> findByUser(User user);

    Optional<Patient> findByUserUsername(String username);

    List<Patient> findAllByOrderByIdDesc();

    long countBy();
}
